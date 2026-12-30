// node test/search.mjs : where holding the track buttons takes you, at the edges of songs
import assert from 'assert'; import fs from 'fs';
const s = fs.readFileSync(new URL('../app/search.js', import.meta.url), 'utf8'), cut = s.slice(s.indexOf('const HOLD'), s.indexOf('let timer')).replaceAll('export ', '');
const {arrive, speed} = new Function(cut + 'return {arrive, speed}')(), len = i => [60, 90, 0][i], go = (i, t) => arrive(i, t, 3, len);
assert.deepEqual(go(0, 12), [0, 12]); assert.deepEqual(go(0, 59.3), [0, 59.3]); assert.deepEqual(go(0, 59.5), [1, 0]); // on into the next song
assert.deepEqual(go(1, -2), [0, 57.4]); assert.deepEqual(go(0, -2), [0, 0]); assert.deepEqual(go(2, 500), [2, 500]); // back into the one before; the start of the disc; a length nobody knows
assert.deepEqual(arrive(1, 95, 2, len), [1, 89.4]); assert.deepEqual(arrive(1, -500, 2, len), [0, 0]); assert(speed(0) < speed(3)); console.log('search: right');
