// The displays of the second models: CD-939, EQ-7, AM-58 and RV-80. Each is drawn only when what it shows has changed
import './analyzer-display.js';
import {BANDS, LAB, MARK, SEVEN} from '../scene/config.js';
import {deck} from '../scene/index.js';
import {ac, an, bandsShown, N} from './amplifier.js';
import {copy, digit, night, peaks, TICK} from './displays.js';
import {clamp, mmss} from './helpers.js';
import {fx, st} from './state.js';
import {src} from './youtube.js';

const LIT = '#c9f3ff',
  DIM = '#7fdcff17',
  RED = '#ff5a40',
  say = (g, s, x, y, size, c, align = 'center', f = LAB) => {
    g.font = `700 ${size}px ${f}`;
    g.textAlign = align;
    g.fillStyle = c;
    g.fillText(s, x, y);
  };

/* CD-939, as filmed: the number of the song, a small triangle and the time, large and white in black glass. Nothing else but a few small signs */
function player() {
  const p = st.mode === 'play' || st.mode === 'pause' ? src()?.pos() : null,
    blink = st.mode === 'pause' && performance.now() % 1000 > 550,
    flash = st.typed && (performance.now() % 500 < 300 ? 1 : 2); // a number being entered
  return {
    key: [
      st.power,
      st.loc,
      st.toc,
      st.i,
      st.mode,
      st.open,
      st.rem,
      st.rep,
      st.rand,
      fx.mute,
      blink,
      st.typed,
      flash,
      p && Math.floor(st.rem ? p.d - p.t : p.t)
    ].join(),
    draw() {
      const {g} = deck.vfd2,
        known = st.power && st.loc === 'in' && st.toc;
      night(g, 1600, 300);
      if (!st.power) return;
      const digits = (s, x) => {
        for (const c of s) {
          if (c === ':') {
            g.fillStyle = LIT;
            g.fillRect(x + 11, 118, 14, 14);
            g.fillRect(x + 5, 182, 14, 14);
            x += 44;
          } else {
            digit(g, c, x, 82, 72, 136);
            x += 92;
          }
        }
      };
      if (!st.typed) digits(st.loc === 'in' ? String(st.i + 1).padStart(2, ' ') : '  ', 300);
      else if (flash === 1) {
        digits(st.typed, 300);
        g.fillStyle = LIT;
        g.fillRect(392, 204, 66, 14); // the empty place for the second digit
      }
      g.beginPath(); // the triangle
      g.moveTo(520, 142);
      g.lineTo(600, 180);
      g.lineTo(520, 218);
      g.closePath();
      g.lineWidth = 9;
      g.strokeStyle = st.mode === 'play' || (st.mode === 'pause' && !blink) ? LIT : DIM;
      g.stroke();
      const t = known && !blink ? mmss(p ? (st.rem ? p.d - p.t : p.t) : 0) : ' :  ';
      if (!st.typed) digits(st.open ? 'OPEN' : t.padStart(5, ' '), 850);
      for (const [s, x, on] of [
        ['REPEAT' + (st.rep === 2 ? ' 1' : ''), 130, st.rep],
        ['SHUFFLE', 130, st.rand],
        ['REMAIN', 1460, st.rem],
        ['MUTE', 1460, fx.mute]
      ])
        say(g, s, x, /REP|REM/.test(s) ? 132 : 200, 38, on ? LIT : '#7fdcff26');
    }
  };
}

/* EQ-7: seven columns for the left and seven for the right side. CURVE: where your curve stands; SPECTRUM: the music. Between them one red column for the whole level */
const SIDES = [0, 1].map(() => SEVEN.map(() => 0)),
  ROWS = 13,
  whole = {at: 0};
let F7;
function hear7() {
  const on = N && (st.mode === 'play' || fx.sanoise);
  F7 ??= new Float32Array(1024);
  SIDES.forEach((side, c) => {
    if (on) an[c].getFloatFrequencyData(F7);
    SEVEN.forEach((b, i) => {
      let m = -120;
      if (on) {
        const w = ac.sampleRate / 2048,
          from = Math.max(1, Math.round(Math.sqrt(BANDS[b] * BANDS[SEVEN[i - 1] ?? 0]) / w)),
          to = Math.min(1023, Math.max(from, Math.floor(Math.sqrt(BANDS[b] * (BANDS[SEVEN[i + 1]] ?? 20000)) / w)));
        for (let k = from; k <= to; k++) m = Math.max(m, F7[k]);
      }
      const goal = Math.round(clamp((m + 66 + b * 1.1) / 50, 0, 1) * ROWS);
      side[i] = Math.max(goal, side[i] - ROWS * (TICK / 900)); // up at once, down in steps
    });
  });
  whole.at = Math.max(Math.round(clamp(1 + Math.log10(Math.max(...peaks()) + 1e-5) / 2, 0, 1) * ROWS), whole.at - ROWS * (TICK / 700));
}
function equalizer() {
  if (fx.eqon) hear7();
  const now = performance.now(),
    [title, more] = now < st.eqT || st.eqarm ? (st.eqLines ?? []) : [],
    // the running text: a short wait, then whole steps of its lamps (3 dots), about seven letters a second
    run = Math.min(Math.max(0, (more?.length ?? 0) * 22 - 520), Math.floor(Math.max(0, now - st.eqAt - 1000) * 0.051) * 3),
    lit = !st.eqarm || title !== 'MEMORY' || now % 1000 < 600, // waiting for a number it flashes
    bars = SIDES.map(s => s.map(Math.round));
  return {
    key: [
      fx.eqon,
      fx.eqin,
      fx.eqview,
      fx.direct,
      fx.eqview ? bars : bandsShown(),
      Math.round(whole.at),
      title,
      more,
      run,
      lit,
      fx.preset,
      st.eqarm,
      fx.pre,
      fx.eqmem.map(m => !!m)
    ].join('|'),
    draw() {
      const {g} = deck.spec2,
        on = fx.eqon,
        live = on && fx.eqin && !fx.direct,
        base = 262,
        step = 15.4;
      night(g, 1920, 310);
      const ink = on ? '#b9d6df' : '#4a585e';
      const shown = bandsShown();
      [250, 800].forEach((x0, c) => {
        SEVEN.forEach((b, i) => {
          const x = x0 + i * 62,
            at = Math.round(((shown[b] + 15) / 30) * (ROWS - 1));
          say(g, ['63', '175', '350', '1k', '2.8k', '5.6k', '16k'][i], x + 21, 46, 30, ink);
          for (let k = 0; k < ROWS; k++) {
            const lit = on && (fx.eqview ? k < bars[c][i] : k === at);
            g.fillStyle = lit ? (live || fx.eqview ? '#8fe6ff' : '#4d8396') : DIM;
            g.fillRect(x, base - (k + 1) * step, 42, step - 5);
          }
        });
        say(g, 'LR'[c], x0 + 206, 300, 27, ink);
      });
      for (const [x, align] of [
        [196, 'right'],
        [1262, 'left']
      ])
        for (const [s, k] of fx.eqview
          ? [
              ['0', 12],
              ['-20', 7],
              ['-40', 2]
            ]
          : [
              ['+15', 12],
              ['0', 6],
              ['-15', 0]
            ])
          say(g, s, x, base - k * step + 2, 26, ink, align);
      say(g, 'dB', 120, 46, 25, ink);
      for (let k = 0; k < ROWS; k++) {
        g.fillStyle = on && k < Math.round(whole.at) ? RED : '#ff5a4022';
        g.fillRect(718, base - (k + 1) * step, 34, step - 6);
      }
      say(g, 'LEVEL', 735, 46, 25, ink);
      // the right side: what it shows, the memories, and one word in red letters
      const box = (s, x, y, w, lit) => {
        g.lineWidth = 3;
        g.strokeStyle = lit ? RED : '#3a4a51';
        g.strokeRect(x, y, w, 48);
        say(g, s, x + w / 2, y + 37, 36, lit ? '#ff8a70' : '#4a585e');
      };
      box('CURVE', 1380, 28, 170, on && !fx.eqview);
      box('SPECTRUM', 1380, 88, 170, on && fx.eqview);
      box('IN', 1380, 148, 80, live);
      box('OUT', 1470, 148, 80, on && !live);
      [0, 1, 2].forEach(i => box('M' + (i + 1), 1580 + i * 108, 28, 94, on && !!fx.eqmem[i]));
      if (!title) say(g, 'INPUT  ' + Math.round(fx.pre * 12) + ' dB', 1380, 236, 36, ink, 'left');
      if (!on) return;
      g.save();
      g.textAlign = 'left';
      g.fillStyle = RED;
      const fit = (t, x, y, size, room) => {
        g.font = `500 ${size}px "DotGothic16"`;
        g.translate(x, y);
        g.scale(Math.min(1, room / g.measureText(t).width), 1);
        g.fillText(t, 0, 0);
        g.setTransform(1, 0, 0, 1, 0, 0);
      };
      if (!title) fit((fx.preset === 'Custom' ? 'YOUR CURVE' : fx.preset).toUpperCase(), 1580, 172, 72, 310);
      else {
        if (lit) fit(title, 1380, 250, 60, 520);
        if (more) {
          g.font = '500 44px "DotGothic16"';
          g.beginPath();
          g.rect(1380, 260, 524, 50);
          g.clip();
          g.fillText(more, 1380 - run, 298);
        }
      }
      g.restore();
    }
  };
}

/* AM-58: the watts of both sides, and where the sound comes from */
export const STEPS58 = [0.003, 0.01, 0.017, 0.03, 0.1, 0.3, 0.95, 3, 5.5, 10, 25, 65];
export const steps58 = peak => STEPS58.filter(w => 65 * peak * peak >= w * 0.98).length; // for an amplifier of 65 watts at full scale
function amplifier() {
  const out = fx.ampow && N ? N.out.gain.value : 0,
    now = peaks().map(p => steps58(p * out)),
    from = !fx.ampow ? -1 : fx.sanoise ? 2 : st.loc !== 'in' ? -1 : st.disc?.kind === 'yt' ? 1 : 0;
  return {
    key: [fx.ampow, fx.amspk, now, from].join(),
    draw() {
      const {g} = deck.watts,
        on = fx.ampow,
        ink = on ? '#d8dfe2' : '#59646a',
        wide = l => `400 ${l}px ${MARK}`;
      night(g, 1380, 300);
      ['FILE', 'YOUTUBE', 'NOISE'].forEach((s, i) => {
        g.font = wide(38);
        g.textAlign = 'center';
        g.fillStyle = from === i ? '#7ff5ef' : '#1d4a78';
        g.fillText(s, 370 + i * 330, 60);
      });
      ['LEFT', 'RIGHT'].forEach((s, c) => {
        const y = c ? 226 : 92;
        g.font = wide(36);
        g.textAlign = 'right';
        g.fillStyle = ink;
        g.fillText(s, 212, y + 32);
        for (let k = 0; k < 12; k++) {
          g.fillStyle = k < now[c] ? '#6ff0ee' : '#123c6e66';
          g.fillRect(236 + k * 76, y, 66, 38);
        }
      });
      STEPS58.forEach((w, k) => {
        if (k % 2 === 0) return;
        g.font = wide(36);
        g.textAlign = 'center';
        g.fillStyle = on ? '#6fe0e8' : '#1d4a78';
        g.fillText(w, 269 + k * 76, 194);
      });
      g.font = wide(32);
      g.textAlign = 'left';
      g.fillStyle = ink;
      g.fillText('WATTS', 1172, 172);
      g.fillText(on && !fx.amspk ? 'SP OFF' : '(8Ω)', 1172, 216);
    }
  };
}

/* RV-80: a tunnel of coloured glass. The echo lights it from its red end outwards */
const TUNNEL = [
  ['#2a7fae', 910, 142], // colour, half its width, half its height
  ['#5fae2c', 760, 128],
  ['#ffc02e', 610, 114],
  ['#ff8a1c', 470, 98],
  ['#ff4a1c', 340, 80],
  ['#ff2038', 215, 58]
];
function tunnel(light) {
  const [pow, on, glow] = light.split(',').map(v => (v === 'true' ? 1 : v === 'false' ? 0 : +v));
  return {
    key: [pow, on, glow].join(),
    draw() {
      const {g} = deck.rev2,
        reach = on ? 1 + (glow / 48) * 6 : pow ? 0.4 : 0;
      g.fillStyle = '#050608';
      g.fillRect(0, 0, 2020, 330);
      TUNNEL.forEach(([c, w, h], i) => {
        const light = clamp(reach - (5 - i), 0, 1),
          next = TUNNEL[i + 1] || [0, 90, 26],
          shade = g.createLinearGradient(1010 - w, 0, 1010 + w, 0),
          edge = (w - next[1]) / (2 * w);
        g.globalAlpha = 0.1 + 0.9 * light;
        // each wall is brightest at its far end, where the light comes from
        for (const [p, k] of [
          [0, 0.55],
          [edge, 1],
          [1 - edge, 1],
          [1, 0.55]
        ])
          shade.addColorStop(p, tint(c, k));
        g.fillStyle = '#050608';
        g.fillRect(1010 - w, 165 - h, w * 2, h * 2);
        g.fillStyle = shade;
        g.beginPath(); // the four walls, seen into the tunnel
        g.moveTo(1010 - w, 165 - h);
        g.lineTo(1010 + w, 165 - h);
        g.lineTo(1010 + w, 165 + h);
        g.lineTo(1010 - w, 165 + h);
        g.fill();
        g.globalAlpha = 1;
        g.strokeStyle = '#0508';
        g.lineWidth = 5;
        g.strokeRect(1010 - w, 165 - h, w * 2, h * 2);
      });
      if (pow) {
        const c = g.createRadialGradient(0, 0, 0, 0, 0, 1);
        c.addColorStop(0, `rgba(255,150,130,${0.25 + (on ? glow / 70 : 0)})`);
        c.addColorStop(1, 'rgba(255,60,50,0)');
        g.save();
        g.globalCompositeOperation = 'lighter';
        g.translate(1010, 165);
        g.scale(420, 70);
        g.fillStyle = c;
        g.fillRect(-1, -1, 2, 2);
        g.restore();
      }
    }
  };
}
const tint = (c, k) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(c.slice(i, i + 2), 16) * k)).join()})`;

const MODELS = {
    cd2: [player, 'vfd2', 'vfdview'],
    eq2: [equalizer, 'spec2', 'eqview'],
    am: [amplifier, 'watts', 'amview'],
    rv2: [tunnel, 'rev2', 'revview']
  },
  drawn = {};
/* `due(id)`: whether that machine is in the picture now; `light`: how far the echo shines, from rings(). Tells whether one was drawn */
export function drawModels(due, fresh, light) {
  let any = false;
  for (const id in MODELS) {
    if (!due(id)) continue;
    const [read, face, view] = MODELS[id],
      {key, draw} = read(light);
    if (key === drawn[id] && !fresh) continue;
    drawn[id] = key;
    draw();
    deck[face].t.needsUpdate = any = true;
    copy(view); // to the side panel
  }
  return any;
}
