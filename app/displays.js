// The light displays of the CD player and the equalizer
import './controls.js';
import {BANDS, hz, KH, RANGE} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {canvas} from '../scene/textures.js';
import {ac, an, anS, bandsShown, knob, N, put} from './amplifier.js';
import {nameOf, singers} from './artwork/design.js';
import {$, clamp, mmss} from './helpers.js';
import {bag} from './player.js';
import {fileSrc, live} from './sources.js';
import {fx, PRESETS, st} from './state.js';
import {src, yt} from './youtube.js';

/* ---------- displays ---------- */
const VW = '#9deaff',
  VC = '#5cc4e6',
  VD = '#7fdcff17',
  VL = '#4d8396',
  VR = '#ff3d2e';
const SEG = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
Object.assign(SEG, {O: '1110111', P: '1111100', E: '1101101', N: '1110110'});
export function digit(g, ch, x, y, w, h) {
  const t = w * 0.13,
    m = SEG[ch] || '0000000';
  g.save();
  g.transform(1, 0, -0.1, 1, h * 0.1 + x, y);
  [
    [0, 0, 1],
    [0, 0, 0],
    [1, 0, 0],
    [0, 1, 1],
    [0, 1, 0],
    [1, 1, 0],
    [0, 2, 1]
  ].forEach(([cx, cy, hz], i) => {
    g.fillStyle = m[i] === '1' ? VW : VD;
    g.beginPath();
    if (hz) {
      const Y = (cy * (h - t)) / 2;
      g.moveTo(t * 0.6, Y + t / 2);
      g.lineTo(t * 1.1, Y);
      g.lineTo(w - t * 1.1, Y);
      g.lineTo(w - t * 0.6, Y + t / 2);
      g.lineTo(w - t * 1.1, Y + t);
      g.lineTo(t * 1.1, Y + t);
    } else {
      const X = cx * (w - t),
        a = (cy * (h - t)) / 2 + t * 0.7,
        b = a + (h - t) / 2 - t * 0.4;
      g.moveTo(X + t / 2, a);
      g.lineTo(X + t, a + t * 0.5);
      g.lineTo(X + t, b - t * 0.5);
      g.lineTo(X + t / 2, b);
      g.lineTo(X, b - t * 0.5);
      g.lineTo(X, a + t * 0.5);
    }
    g.fill();
  });
  g.restore();
}
const num = (g, s, x, y, w, h) => {
  for (const c of s) {
    if (c === ':') {
      g.fillStyle = VW;
      g.fillRect(x + 9, y + h * 0.28, 13, 13);
      g.fillRect(x + 3, y + h * 0.66, 13, 13);
      x += 36;
    } else {
      digit(g, c, x, y, w, h);
      x += w + 16;
    }
  }
};
for (const x of [deck.vfd, deck.spec, deck.disp]) x.g.dots = true; // the light displays use the panel's dot font; it has one weight and no Khmer, which falls back to the Khmer font. Printed covers use this function too, in the normal font
export const font = (g, s, w = 600) => {
  g.font = g.dots ? `500 ${s * 1.06}px "DotGothic16",${KH}` : `${w} ${s}px ${KH}`;
};
export function fit(g, s, x, y, max, size, w = 500) {
  font(g, size, w);
  const m = g.measureText(s).width;
  if (m > max) font(g, Math.max(size * 0.72, (size * max) / m), w);
  if (g.measureText(s).width > max) {
    while (s.length > 1 && g.measureText(s + '…').width > max) s = s.slice(0, -1);
    s += '…';
  }
  g.fillText(s, x, y);
}
/* The dark glass, painted once per size: its soft shading took over half the time of a display, 30 times a second */
const glass = {};
export const night = (g, w, h) => {
  if (!glass[w]) {
    const n = (glass[w] = canvas(w, h, true)),
      b = n.createLinearGradient(0, 0, 0, h);
    b.addColorStop(0, '#141b20');
    b.addColorStop(0.5, '#090d10');
    b.addColorStop(1, '#0c1216');
    n.fillStyle = b;
    n.fillRect(0, 0, w, h);
  }
  g.drawImage(glass[w].canvas, 0, 0);
};
const chip = (g, s, x, y, w, h, on) => {
  g.lineWidth = 3;
  if (on) {
    g.fillStyle = VC;
    g.fillRect(x, y, w, h);
  } else {
    g.strokeStyle = '#2f5361';
    g.strokeRect(x + 1, y + 1, w - 2, h - 2);
  }
  g.textAlign = 'center';
  g.fillStyle = on ? '#04161d' : VL;
  font(g, h * 0.58);
  g.fillText(s, x + w / 2, y + h * 0.7);
  g.textAlign = 'left';
};

/* measured levels: 18 spectrum bands, and left and right peaks. Only audio files can be measured. */
export const bars = BANDS.map(() => 0),
  hold = BANDS.map(() => 0),
  aim = BANDS.map(() => 0),
  TICK = 1000 / 30,
  ROWS = 16;
/* Motion of the Akai EA-A7's display, measured frame by frame: a bar jumps to a louder level at once, then steps down one whole
   block at a time, slower near the bottom and in the bass. rise() moves any bar this way; `rate` is milliseconds per block. */
const bar1 = () => ({at: 0, wait: 0, cap: 0, hang: 0});
function rise(b, to, rate, step = 1) {
  if (to >= b.at) {
    b.at = to;
    b.wait = rate;
  } else if ((b.wait -= TICK) <= 0) {
    b.at = Math.max(to, b.at - step);
    b.wait += rate;
  }
  if (b.at >= b.cap) {
    b.cap = b.at;
    b.hang = 700;
  } else if ((b.hang -= TICK) <= 0) {
    b.cap = Math.max(b.at, b.cap - step);
    b.hang += 45;
  } // the red cap waits, then drops
}
export const cells = BANDS.map(bar1),
  meter = [bar1(), bar1()];
export function motion() {
  measure();
  levels();
  cells.forEach((b, i) => {
    rise(b, Math.round(aim[i] * ROWS), (92 - (b.at / ROWS) * 46) * (1 + Math.max(0, 5 - i) * 0.09));
    bars[i] = b.at / ROWS;
    hold[i] = b.cap / ROWS;
  });
  meter.forEach((b, c) => rise(b, Math.round(along(pk[c]) * 44), 50, 2));
}
const pk = [-90, -90];
export const peaks = () => pk.map(d => (d <= -90 ? 0 : 10 ** (d / 20))); // left and right, 0 to 1, before the volume
let FB, TB;
const sounding = () => anS && (fx.sanoise || ((src() === fileSrc || (src() === yt && live.on)) && st.mode === 'play'));
function measure() {
  // the true level of each band right now
  if (!sounding()) {
    aim.fill(0);
    return;
  }
  FB ??= new Float32Array(anS.frequencyBinCount);
  anS.getFloatFrequencyData(FB);
  const w = ac.sampleRate / anS.fftSize;
  BANDS.forEach((f, i) => {
    const a = Math.round(Math.sqrt(f * (BANDS[i - 1] || f / 2)) / w),
      b = Math.floor(Math.sqrt(f * (BANDS[i + 1] || f * 1.41)) / w);
    let m = -120;
    for (let k = Math.max(1, a); k <= Math.min(FB.length - 1, Math.max(a, b)); k++) m = Math.max(m, FB[k]);
    aim[i] = clamp((m + 66 + i * 1.1) / 50, 0, 1);
  });
}
function levels() {
  // left and right peaks since the last tick
  if (!sounding()) {
    pk[0] = pk[1] = -90;
    return;
  }
  TB ??= new Float32Array(2048);
  an.forEach((x, c) => {
    x.getFloatTimeDomainData(TB);
    let m = 0;
    for (const s of TB) m = Math.max(m, Math.abs(s));
    pk[c] = 20 * Math.log10(m || 1e-5);
  });
}

/* The track chart: twenty numbers while the disc is being read, then only the ones this album has. The one playing blinks, and those already played go out. */
function chart(g, x, y, half) {
  const D = st.disc,
    n = D?.tracks.length || 0,
    lit = st.loc === 'in',
    known = lit && st.toc,
    page = known ? Math.floor(st.i / 20) * 20 : 0,
    on = st.mode === 'play' || st.mode === 'pause',
    w = 58,
    h = 40;
  g.strokeStyle = known || st.mode === 'read' || st.open ? VC : '#24434f';
  g.lineWidth = 2;
  g.beginPath();
  for (let i = 0; i <= 5; i++) {
    g.moveTo(x + i * w, y);
    g.lineTo(x + i * w, y + 4 * h);
  }
  for (let i = 0; i <= 4; i++) {
    g.moveTo(x, y + i * h);
    g.lineTo(x + 5 * w, y + i * h);
  }
  g.stroke();
  g.textAlign = 'center';
  font(g, 36, 700);
  for (let c = 0; c < 20; c++) {
    const k = page + c,
      here = known && k === st.i && on,
      left = st.rand ? k === st.i || !bag || bag.includes(k) : k >= st.i,
      show = !known ? st.mode === 'read' || st.open : k < n && (here ? half || st.mode === 'pause' : left);
    if (here && show) {
      g.fillStyle = VC;
      g.fillRect(x + (c % 5) * w + 3, y + ((c / 5) | 0) * h + 3, w - 6, h - 6);
    }
    g.fillStyle = here && show ? '#04161d' : show ? VW : VD;
    if (show || !known) g.fillText(k + 1, x + ((c % 5) + 0.5) * w, y + ((c / 5) | 0) * h + 33);
  }
  g.textAlign = 'left';
}

/* CD player: level meter, modes, time and title */
const SCALE = [
  [-60, 0],
  [-40, 0.08],
  [-30, 0.19],
  [-20, 0.31],
  [-10, 0.47],
  [-5, 0.59],
  [0, 0.71],
  [2, 0.79],
  [4, 0.87],
  [6, 0.95],
  [7, 1]
]; // 0 on the scale is -6 dBFS, so +6 is full scale
const along = d => {
  d = clamp(d + 6, -60, 7);
  let i = 0;
  while (i < SCALE.length - 2 && SCALE[i + 1][0] < d) i++;
  const [a, p] = SCALE[i],
    [b, q] = SCALE[i + 1];
  return p + ((q - p) * (d - a)) / (b - a);
};
/* The side panel shows the same displays. Copying one takes as long as drawing it, so only those you can see are copied, and at once when they come into view */
const inView = new Set();
export const copy = id => inView.has(id) && $(id).getContext('2d').drawImage(deck[$(id).dataset.face].g.canvas, 0, 0); // data-face: the display of the model in your stack
{
  const eye = new IntersectionObserver(l => {
    for (const {target, isIntersecting} of l) {
      inView[isIntersecting ? 'add' : 'delete'](target.id);
      copy(target.id);
    }
  });
  for (const id of ['vfdview', 'eqview', 'spview', 'saview', 'revview', 'amview']) eye.observe($(id));
}
export function drawVfd() {
  const {g, t} = deck.vfd;
  night(g, 1488, 552);
  t.needsUpdate = true;
  if (!st.power) return copy('vfdview');
  const D = st.disc,
    lit = st.loc === 'in',
    s = src(),
    p = st.mode === 'play' || st.mode === 'pause' ? s?.pos() : null,
    n = D?.tracks.length || 0;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  const X = 120,
    L = 1320;
  ['L', 'R'].forEach((c, i) => {
    const y = i ? 156 : 34;
    g.fillStyle = VW;
    font(g, 48, 700);
    g.fillText(c, 44, y + 32);
    const v = meter[i].at,
      h = meter[i].cap - 1;
    for (let k = 0; k < 44; k++) {
      const o = k < v || k === h;
      g.fillStyle = o ? (k > 31 ? VR : VW) : VD;
      g.fillRect(X + (k * L) / 44, y + 4, L / 44 - 7, 20);
    }
  });
  g.textAlign = 'center';
  font(g, 48, 700);
  g.fillStyle = VW;
  g.fillText('dB', 62, 124);
  for (const [d, q] of SCALE.slice(1, -1)) {
    g.fillStyle = d >= 0 ? VR : VW;
    g.fillText(Math.abs(d), X + q * L, 124);
  }
  chip(g, st.rep === 2 ? 'LOOP 1' : 'LOOP', 40, 236, 150, 62, st.rep > 0);
  chip(g, 'RAND', 206, 236, 150, 62, st.rand);
  chip(g, 'DIRECT', 40, 312, 150, 62, fx.direct);
  chip(g, 'MUTE', 206, 312, 150, 62, fx.mute);
  g.fillStyle = st.mode === 'play' ? VW : VD;
  g.beginPath();
  g.moveTo(396, 270);
  g.lineTo(454, 306);
  g.lineTo(396, 342);
  g.fill();
  if (st.mode === 'pause') {
    g.fillStyle = VW;
    g.fillRect(396, 270, 20, 72);
    g.fillRect(432, 270, 20, 72);
  }
  const half = performance.now() % 1000 > 550,
    blink = st.mode === 'pause' && half,
    known = lit && st.toc;
  font(g, 38, 700);
  g.fillStyle = VL;
  g.fillText('TRACK', 496, 256);
  num(g, lit ? String(st.i + 1).padStart(2, '0') : '  ', 498, 272, 56, 104);
  g.fillStyle = VL;
  font(g, 44, 700);
  g.fillText(known ? `/${n}` : '', 646, 376);
  g.textAlign = 'right';
  font(g, 38, 700);
  g.fillText(st.open ? '' : st.rem ? 'REMAINING' : 'TIME', 1112, 256);
  g.textAlign = 'left';
  num(
    g,
    st.open ? 'OPEN' : known && !blink ? mmss(p ? (st.rem ? p.d - p.t : p.t) : 0).padStart(5, '0') : '  :  ',
    st.open ? 776 : 748,
    272,
    66,
    104
  );
  chart(g, 1156, 222, half);
  g.textAlign = 'left';
  g.fillStyle = '#7fdcff30';
  g.fillRect(40, 396, 1408, 2);
  const T = D?.tracks[st.i],
    msg = performance.now() < st.msgT && st.msg;
  g.fillStyle = VW;
  fit(g, msg || (st.mode === 'read' && !st.toc ? 'Reading the disc' : lit ? T.title : D ? nameOf(D) : 'No disc'), 44, 462, 1400, 66, 700);
  const q = msg ? '' : s === yt && lit ? (live.on ? 'YouTube, live' : 'YouTube') : D?.kind === 'file' ? T?.q || D.q || '' : '';
  font(g, 40);
  g.textAlign = 'right';
  g.fillStyle = VL;
  g.fillText(q, 1444, 528);
  const w = g.measureText(q).width;
  g.textAlign = 'left';
  g.fillStyle = VC;
  fit(
    g,
    D ? [...new Set([(lit && T.artist) || singers(D) || D.artist, nameOf(D)])].filter(Boolean).join('  ·  ') : msg ? '' : 'Insert a CD',
    44,
    528,
    1360 - w,
    46
  );
  copy('vfdview');
}

/* equalizer: slider handles and spectrum side by side, as in a software player */
const EQX = 104,
  EQW = 63,
  EQT = 96,
  EQH = 408; // columns start, column width, top and height of the ±15 dB field
export function drawSpec() {
  const {g, t} = deck.spec;
  night(g, 1400, 660);
  t.needsUpdate = true;
  if (fx.eqon) {
    const s = src(),
      p = st.mode === 'play' || st.mode === 'pause' ? s?.pos() : null,
      on = fx.eqon && !fx.direct,
      Y = v => EQT + EQH / 2 - ((v / RANGE) * EQH) / 2;
    g.textBaseline = 'alphabetic';
    const name = fx.preset in PRESETS ? fx.preset : 'Custom';
    if (performance.now() < st.eqT) {
      g.fillStyle = VC;
      g.fillRect(28, 8, 1344, 56);
      g.fillStyle = '#04161d';
      g.textAlign = 'center';
      fit(g, st.eqMsg, 700, 54, 1280, 52, 700);
    } // lit only while something is being changed
    g.fillStyle = '#7fdcff55';
    for (let x = 28; x < 1372; x += 9) {
      g.fillRect(x, 70, 3, 3);
      g.fillRect(x, 556, 3, 3);
    }
    font(g, 40, 700);
    for (const v of [15, 12, 9, 6, 3, 0, -3, -6, -9, -12, -15]) {
      g.fillStyle = VL;
      g.textAlign = 'right';
      if (v % 6 === 0) g.fillText(v > 0 ? '+' + v : v, 88, Y(v) + 14);
      g.fillStyle = v ? '#7fdcff14' : '#7fdcff40';
      g.fillRect(94, Y(v) - 1, 1274, 2);
    }
    const N = ROWS * 2,
      seg = EQH / N,
      handle = (x, v, live) => {
        g.fillStyle = '#7fdcff1c';
        g.fillRect(x + 11, EQT, 4, EQH);
        const y = clamp(Y(v), EQT + 12, EQT + EQH - 12);
        g.fillStyle = live ? VW : VL;
        g.fillRect(x, y - 14, 26, 28);
        g.fillStyle = '#0a2430';
        g.fillRect(x + 4, y - 2, 18, 4);
      };
    const shown = bandsShown();
    BANDS.forEach((f, i) => {
      const x = EQX + i * EQW;
      handle(x, shown[i], on);
      for (let k = 0; k < N; k++) {
        const q = (k + 0.5) / N;
        g.fillStyle = q < bars[i] ? VC : VD;
        g.fillRect(x + 31, EQT + EQH - (k + 1) * seg + 2, 24, seg - 4);
      }
      if (hold[i] > 0.03) {
        g.fillStyle = VR;
        g.fillRect(x + 31, EQT + EQH - hold[i] * EQH - 3, 24, 6);
      }
      if (i % 2 === 0) {
        g.textAlign = 'center';
        font(g, 40, 700);
        g.fillStyle = VC;
        g.fillText(hz(f), x + 28, 545);
      }
    }); // every second band has its name, large enough to read
    handle(1290, fx.pre * 12, !fx.direct);
    g.textAlign = 'center';
    g.fillStyle = VC;
    font(g, 40, 700);
    g.fillText('PRE', 1318, 545);
    const base = 630;
    chip(g, on ? 'ON' : 'OFF', 30, 580, 124, 66, on);
    g.fillStyle = VC;
    font(g, 44, 700);
    g.fillText(fx.direct ? 'DIRECT' : 'EQ', 176, base);
    g.fillText('L', 384, base);
    g.fillText('R', 712, base);
    g.fillStyle = '#7fdcff24';
    g.fillRect(418, 608, 280, 12);
    g.fillStyle = VW;
    g.fillRect(418 + ((fx.bal + 1) / 2) * 250, 598, 30, 32);
    const gr = p && (s === fileSrc || live.on) ? N2() : 0;
    g.fillStyle = VL;
    g.fillText(`GR ${Math.abs(gr) < 0.05 ? '0.0' : gr.toFixed(1)}`, 780, base);
    chip(g, name, 986, 580, 386, 66, on && name !== 'Flat');
  }
  copy('eqview');
}
export const N2 = () => N.comp.reduction + N.lim.reduction; // gain reduction, in dB
{
  // the copy in the panel can be dragged: each column is a slider. It stays locked until clicked, so scrolling past never changes the sound
  const c = $('eqview');
  let k = null,
    armed = false,
    since = 0;
  const arm = v => {
    armed = v && c.dataset.face === 'spec'; // the EQ-7's picture only shows: it has keys, not sliders
    since = performance.now();
    c.parentElement.classList.toggle('armed', armed);
    $('eqhint').textContent = v
      ? 'Unlocked: drag or scroll a band. Move the mouse away to lock it.'
      : 'Locked: press the display to adjust it.';
  };
  arm(false);
  addEventListener('pointerdown', e => {
    if (armed && e.target !== c) arm(false);
  });
  addEventListener('keydown', e => {
    if (armed && e.key === 'Escape') arm(false);
  });
  c.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse' && !k) arm(false);
  });
  const at = e => {
      const r = c.getBoundingClientRect(),
        x = ((e.clientX - r.left) / r.width) * 1400,
        y = ((e.clientY - r.top) / r.height) * 660;
      return {x, y, v: ((EQT + EQH / 2 - y) / (EQH / 2)) * RANGE};
    },
    set = p => put(k, k === 'pre' ? p.v / 12 : p.v),
    col = x => {
      const i = Math.floor((x - EQX) / EQW);
      return x > 1260 ? 'pre' : i >= 0 && i < BANDS.length ? 'eq' + i : null;
    };
  c.onclick = () => {
    if (!armed && !moved) arm(true);
  };
  let moved = false;
  c.onpointerdown = e => {
    if (c.dataset.face !== 'spec') armed = false;
    moved = armed;
    if (!armed || performance.now() - since < 400) return;
    const p = at(e);
    if (p.y < 80 || p.y > EQT + EQH + 20) return;
    k = col(p.x);
    if (k) {
      c.setPointerCapture(e.pointerId);
      set(p);
    }
  };
  c.onpointermove = e => {
    if (k) set(at(e));
  };
  c.onpointerup = c.onpointercancel = e => {
    k = null;
    const r = c.getBoundingClientRect();
    if (e.pointerType === 'mouse' && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) arm(false);
  };
  c.ondblclick = e => {
    const p = at(e),
      q = armed && c.dataset.face === 'spec' && performance.now() - since > 900 && p.y > 80 && p.y < EQT + EQH + 20 && col(p.x);
    if (q) knob(q, null);
  };
  c.addEventListener(
    'wheel',
    e => {
      const q = armed && c.dataset.face === 'spec' && col(at(e).x);
      if (q) {
        e.preventDefault();
        knob(q, -Math.sign(e.deltaY), true);
      }
    },
    {passive: false}
  );
}
