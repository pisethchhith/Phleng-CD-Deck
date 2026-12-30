// node test/dot-letters.mjs : the display's letters, written out so that they can be read
import assert from 'assert'; import {lampsOf} from '../app/dot-letters.js';
const show = s => { const l = new Set(lampsOf(s).map(p => p.join())); return Array.from({length: 7}, (_, y) => Array.from({length: s.length * 6 - 1}, (_, x) => (l.has(x + ',' + y) ? '#' : '.')).join('')); };
assert.deepEqual(show('i'), ['..#..', '.....', '.##..', '..#..', '..#..', '..#..', '.###.']); assert.deepEqual(show('0'), ['.###.', '#...#', '#...#', '#...#', '#...#', '#...#', '.###.'], 'no slash, or it reads as an 8; so it is the same as the O'); assert.deepEqual(lampsOf('ខ្មែរ'), []);
for (let a = 33; a < 123; a++) for (let b = a + 1; b < 123; b++) if (a !== 48 || b !== 79) assert.notDeepEqual(show(String.fromCharCode(a)), show(String.fromCharCode(b)), String.fromCharCode(a, b)); if (process.argv[2]) console.log(show(process.argv[2]).join('\n').replaceAll('.', ' ')); console.log('dot letters: right');
