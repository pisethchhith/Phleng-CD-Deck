// node test/shelf.mjs : the saved order of the CDs
import assert from 'assert'; import {inOrder} from '../app/order.js';
const list = ids => ids.map(id => ({id})), order = (have, saved) => inOrder(list(have), saved).map(d => d.id).join('');
assert.equal(order(['a', 'b', 'c'], ['c', 'a', 'b']), 'cab'); assert.equal(order(['a', 'b', 'c'], []), 'abc', 'nothing saved keeps them as they are'); assert.equal(order(['a', 'b', 'c', 'd'], ['c', 'a']), 'cabd', 'new CDs go last'); assert.equal(order(['a', 'c'], ['c', 'b', 'a']), 'ca', 'removed CDs leave no gap'); console.log('shelf order: right');
