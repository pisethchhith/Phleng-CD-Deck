// node test/shelf.mjs : the saved order of the CDs
import fs from 'fs'; import assert from 'assert';
const js = fs.readFileSync(new URL('../deck.js', import.meta.url), 'utf8'), i = js.indexOf('export const inOrder ='), inOrder = new Function(js.slice(i + 7, js.indexOf('\n', i)) + '\n; return inOrder')();
const list = ids => ids.map(id => ({id})), order = (have, saved) => inOrder(list(have), saved).map(d => d.id).join('');
assert.equal(order(['a', 'b', 'c'], ['c', 'a', 'b']), 'cab'); assert.equal(order(['a', 'b', 'c'], []), 'abc', 'nothing saved keeps them as they are'); assert.equal(order(['a', 'b', 'c', 'd'], ['c', 'a']), 'cabd', 'new CDs go last'); assert.equal(order(['a', 'c'], ['c', 'b', 'a']), 'ca', 'removed CDs leave no gap'); console.log('shelf order: right');
