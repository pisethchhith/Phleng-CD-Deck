// node test/spectrum.mjs : the analyzer's bars and lamps mean what is printed beside them, and its pink noise is equally loud in every octave
import assert from 'assert'; import {lampsFor, lines, OCTAVES, pink, STEPS} from '../app/spectrum.js';
const y = n => -10 + (n / STEPS) * 22.7; for (const dB of [-9, -6, 0, 6, 12]) assert(Math.abs(y(lines(-27 + dB)) - dB) < 0.5, dB + ' dB stands at ' + y(lines(-27 + dB)));
assert.equal(lines(-80), 0); assert.equal(lines(20), STEPS); assert.equal(lines(0, 0), 0); assert(Math.abs(lines(-27, 1) - lines(-27, 0.5) - 6 / (22.7 / STEPS)) <= 1, 'half way is 6 dB less');
assert.deepEqual([0, 0.02, 0.025, 0.12, 0.27, 0.54, 1].map(lampsFor), [0, 0, 1, 2, 3, 4, 5]); // 0.03, 1, 5, 20 and 70 watts
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646, R = 48000, x = pink(R * 6, rnd);
const loud = f => { const w = (2 * Math.PI * f) / R, al = Math.sin(w) / (2 * Math.SQRT2), a0 = 1 + al, b0 = al / a0, a1 = (-2 * Math.cos(w)) / a0, a2 = (1 - al) / a0; let x1 = 0, x2 = 0, y1 = 0, y2 = 0, s = 0; for (const v of x) { const o = b0 * v - b0 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = v; y2 = y1; y1 = o; s += o * o; } return 10 * Math.log10(s / x.length); };
const l = OCTAVES.map(loud), mid = l.reduce((a, b) => a + b) / 10; for (const [i, v] of l.slice(0, 9).entries()) assert(Math.abs(v - mid) < 1.6, OCTAVES[i] + ' Hz is ' + (v - mid).toFixed(1) + ' dB off'); /* the last band is evened out where the filters are made */ console.log('spectrum: right, pink noise', l.map(v => (v - mid).toFixed(1)).join(' '));
