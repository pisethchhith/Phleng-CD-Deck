// node test/rules.mjs : the website's safety rules still know every script written inside the pages. After changing one, put the new sha256 it prints into vercel.json
import fs from 'fs'; import assert from 'assert'; import {createHash} from 'crypto';
const at = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').replace(/\r\n/g, '\n'), csp = JSON.parse(at('vercel.json')).headers[0].headers.find(h => h.key === 'Content-Security-Policy').value;
for (const f of ['index.html', 'speaker.html']) for (const m of at(f).matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) { const sha = `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`; assert(csp.includes(sha), `${f}: vercel.json needs ${sha}`); }
const files = ['app', 'scene'].flatMap(d => fs.readdirSync(new URL('../' + d, import.meta.url), {recursive: true}).filter(f => f.endsWith('.js')).map(f => d + '/' + f.replaceAll('\\', '/')));
for (const f of ['index.html', 'speaker.html', ...files]) assert(!/<[a-z][^>]*\son[a-z]+="/.test(at(f)), f + ': an onclick="" in the page would be blocked'); console.log('safety rules: right');
