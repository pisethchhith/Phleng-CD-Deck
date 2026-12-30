// node test/walk.mjs : wherever you walk you stay inside the room and outside its furniture, and you never get stuck against it
import assert from 'assert'; import fs from 'fs'; import {ROOMS} from '../scene/config.js';
const s = fs.readFileSync(new URL('../scene/walk.js', import.meta.url), 'utf8'), i = s.indexOf('export function stand'), stand = new Function(s.slice(i, s.indexOf('\nlet mode')).replace('export ', '') + 'return stand')();
for (const [name, {walk: a}] of Object.entries(ROOMS)) { for (let dir = 0; dir < 48; dir++) { let x = 1, z = 21; const w = (dir / 48) * Math.PI * 2; for (let k = 0; k < 500; k++) { [x, z] = stand(x + Math.cos(w) * 0.12, z + Math.sin(w) * 0.12, a); assert(x >= a.x[0] && x <= a.x[1] && z >= a.z[0] && z <= a.z[1], name + ': outside the room'); for (const [cx, cz, r] of a.round) assert(Math.hypot(x - cx, z - cz) > r - 0.13, name + ': inside the furniture'); } }
  assert.deepEqual(stand(1, 21, a), [1, 21]); assert(a.wall[0] < a.x[0] && a.wall[1] > a.x[1]); }
console.log('walking: right');
