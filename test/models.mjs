// node test/models.mjs : the seven wide bands of the EQ-7 together move all eighteen evenly, and the AM-58 lights the right number of watts
import assert from 'assert'; import fs from 'fs'; import {BANDS, SEVEN} from '../scene/config.js';
const read = f => fs.readFileSync(new URL('../app/' + f, import.meta.url), 'utf8');
const hat = new Function('SEVEN', read('amplifier.js').match(/export const (hat = [\s\S]*?\n\};)/)[1].replace('hat =', 'return') )(SEVEN);
BANDS.forEach((_, i) => { const sum = SEVEN.reduce((s, _, j) => s + hat(j, i), 0); assert(Math.abs(sum - 1) < 1e-9, 'band ' + i); }); SEVEN.forEach((b, j) => assert.equal(hat(j, b), 1));
const steps = eval(read('model-displays.js').match(/STEPS58 = (\[[^\]]*\])/)[1]), lit = p => steps.filter(w => 65 * p * p >= w * 0.98).length;
assert.equal(lit(1), 12); assert.equal(lit(0), 0); assert.equal(lit(Math.sqrt(3 / 65)), steps.indexOf(3) + 1); assert.deepEqual([...steps].sort((a, b) => a - b), steps); console.log('models: right');
