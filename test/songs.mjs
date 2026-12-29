// node test/songs.mjs : song lists from a video's description, and from the words read off a back cover
import fs from 'fs'; import assert from 'assert';
const js = fs.readFileSync(new URL('../deck.js', import.meta.url), 'utf8'), get = n => { const i = js.indexOf('export function ' + n); return new Function(js.slice(i + 7, js.indexOf('\n}\n', i) + 2) + '; return ' + n)(); }, parseTracks = get('parseTracks'), songLines = get('songLines'), spotifyLinks = get('spotifyLinks');
assert.deepEqual(spotifyLinks('https://open.spotify.com/intl-de/album/4aawyAB9vmqN3uQ7FjRGTy?si=x\nhttps://open.spotify.com/track/2iblMMIgSznA464mNov7A8\nspotify:track:2iblMMIgSznA464mNov7A8 https://youtu.be/abc'), ['album:4aawyAB9vmqN3uQ7FjRGTy', 'track:2iblMMIgSznA464mNov7A8'], 'Spotify links, each once');
assert.deepEqual(parseTracks('01- បេះដូង (ណុប បាយ៉ារិទ្ធ) ▶ 00:00 \n02- នឹកស្នេហ៍ (ព្រាប សុវត្ថិ) ▶ 04:18'), [{s: 0, title: 'បេះដូង', artist: 'ណុប បាយ៉ារិទ្ធ'}, {s: 258, title: 'នឹកស្នេហ៍', artist: 'ព្រាប សុវត្ថិ'}], 'the arrow before the time');
assert.deepEqual(parseTracks('| 00:00 | ០១.ម៉ារីយ៉ា (តូ)\n| 04:41 | ០២.អូនរាំ (តូ)').map(t => t.title + '/' + t.artist), ['ម៉ារីយ៉ា/តូ', 'អូនរាំ/តូ'], 'the time first, Khmer numbers');
assert.equal(parseTracks('៣៥ថ្ងៃ (ខេម) 08:30')[0].title, '៣៥ថ្ងៃ', 'a number that belongs to the title');
const row = (y, ...parts) => { let x = 0; return parts.flatMap(p => { x += 200; return p.split(' ').map(t => { const w = {t, x0: x, x1: x + t.length * 14, h: 40, y}; x = w.x1 + 10; return w; }); }); }, names = ['មួយ', 'ពីរនាក់', 'បីយប់', 'បួនខែ', 'ប្រាំឆ្នាំ', 'ប្រាំមួយ'];
assert.deepEqual(songLines([row(0, 'RASMEY HANG MEAS'), ...names.map((n, i) => row(50 + i * 50, `0${i + 1}. ${n}`, 'ព្រាប សុវត្ថិ')), row(400, 'Tel : 023 428563')]).map(s => s.title + '/' + s.artist), names.map(n => n + '/ព្រាប សុវត្ថិ'), 'one column');
assert.deepEqual(songLines([0, 1, 2].map(i => row(i * 50, `${i + 1}. ${names[i]}`, 'ទូច ស៊ុននិច', `${i + 4}. ${names[i + 3]}`, 'ទូច ស៊ុននិច'))).map(s => s.title), names, 'two columns, the left one first');
assert.equal(songLines([row(0, 'WARNING ALL RIGHTS RESERVED')]), null, 'no songs, no list'); console.log('songs: right');
