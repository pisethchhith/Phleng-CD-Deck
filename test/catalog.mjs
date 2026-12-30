// node test/catalog.mjs : every button and knob a machine in the gallery is explained by really exists on it, and every machine is told completely
import assert from 'assert'; import fs from 'fs'; import {CATALOG, KINDS, partOf} from '../app/catalog.js';
const src = {cd: 'cd-player', eq: 'equalizer', sp: 'processor', rv: 'reverb', sa: 'analyzer', cd2: 'cd-player-939', eq2: 'equalizer-7', am: 'amplifier-58', rv2: 'reverb-80'}, read = f => fs.readFileSync(new URL(`../scene/${f}.js`, import.meta.url), 'utf8');
for (const m of CATALOG) {
  assert(m.kind in KINDS && m.name && m.title && m.lead && m.what && m.how.length >= 2 && m.know, m.id + ' is not told completely');
  for (const [names, title, text] of m.parts) { assert(title && text, m.id); for (const n of names) if (typeof n === 'string') { if (n === 'back') { assert(/\nrear\(/.test(read(src[m.id])), m.id + ' has no back'); continue; } const [a] = n.split(':'); assert(new RegExp(`'${n}'|'${a}:'|'${a.replace(/\d+$/, '')}' \\+`).test(read(src[m.id])), `${m.id}: there is no ${n}`); } }
}
for (const [id, n] of [['eq2', 'eqw0'], ['eq2', 'eqm:2'], ['eq2', 'pre:-1'], ['rv2', 'rvk:Temple'], ['cd2', 't10']]) assert(partOf(id, n), id + ' ' + n); assert.equal(partOf('eq', 'eq12')[1], 'Middle sliders'); assert.equal(partOf('eq', 'eqnext')[1], 'Presets'); assert.equal(partOf('sp', 'field:Opera')[1], 'Rooms'); assert.equal(partOf('cd', 't17')[1], 'Buttons 1 to 20'); for (let i = 0; i < 18; i++) assert(partOf('eq', 'eq' + i), 'slider ' + i); console.log('catalog: right');
