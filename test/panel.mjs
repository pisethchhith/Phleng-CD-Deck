// node test/panel.mjs : whatever can be pressed or turned on a deck can also be done in the side panel, or is on the short list below
import assert from 'assert'; import fs from 'fs';
const read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), all = (s, re) => [...s.matchAll(re)].map(m => m[1]), quoted = s => all(s, /'([^']+)'/g);
const panel = read('app/panel.js'), amp = read('app/amplifier.js'), list = n => quoted(amp.match(new RegExp(`\\b${n} = \\[([^\\]]*)\\]`))[1]);
const here = new Set([...all(read('index.html'), /data-act="([^"]+)"/g), ...all(panel, /(?:keys\('\w+',|sliders\()\s*\[([^\]]*)\]/g).flatMap(quoted), ...quoted(panel.match(/\$\('keys'\)\.innerHTML = \[([\s\S]*?)\]\s*\.map/)[1]), ...list('PROC'), ...list('AMP'), ...list('REV'), 'pre', 'vol', 'eqw', ...all(read('index.html'), /id="m-(\w+)"/g).map(m => 'sam:' + m)]);
const ELSEWHERE = {row: 'lamps, not a key', t: 'the tracklist', n: 'the tracklist', play: 'Play or pause', pause: 'Play or pause', info: 'the Hide button', eq: 'drag the picture', pa: 'the sliders', pb: 'the sliders', main: 'the sliders', second: 'the sliders', band: 'the sliders', slope: 'the three Q keys', 'field:': 'the Sound field list', fieldup: 'the Sound field list', fielddown: 'the Sound field list', fs: 'the Sampling list', k32: 'the Sampling list', k44: 'the Sampling list', k48: 'the Sampling list', 'rvk:': 'the Room list', revroom: 'the Room list', revoff: 'the Reverberation key'};
for (const f of ['cd-player', 'cd-player-939', 'equalizer', 'equalizer-7', 'processor', 'analyzer', 'amplifier-58', 'reverb', 'reverb-80']) {
  const s = read(`scene/${f}.js`), found = [...all(s, /\b(?:btn|named|knob|lever)\(\s*\w+,\s*'([^']+)'/g), ...all(s, /\bpress\(\s*'([^']+)'/g), ...all(s, /\[\s*'([a-z][a-z0-9]*(?::[^']+)?)',\s*(?:\[|'[^']*',)/g), ...all(s, /'([a-z]+:?)'\s*\+/g)];
  assert(found.length > 3, f + ' was not read'); for (const n of found) assert(here.has(n) || n in ELSEWHERE, `${f}: ${n} is not in the side panel`);
}
console.log('panel: right');
