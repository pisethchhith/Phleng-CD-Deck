// Reads song lists, album names and singers out of titles and descriptions. Text in, text out

export function parseTracks(text) {
  const out = [];
  for (const line of String(text || '').split('\n')) {
    const m = line.match(/(?:(\d{1,2}):)?(\d{1,3}):(\d{2})(?!\d)/);
    if (!m) continue;
    const t = line
        .replace(m[0], ' ')
        .replace(/^\s*[-–—~]\s*(?:\d{1,2}:)?\d{1,3}:\d{2}/, '')
        .replace(/[\u200b\ufeff]/g, '')
        .replace(/^[\s|()[\]\-–—•.:▶►]+|[\s|\-–—•:▶►]+$/g, '')
        .replace(/^[\d០-៩]{1,3}[.)\s:-]+/, '')
        .replace(/^[\s|•·\-–—]+/, '')
        .trim(),
      a = t.match(/^(.+?)\s*\(([^()]+)\)$/);
    out.push({s: (+m[1] || 0) * 3600 + +m[2] * 60 + +m[3], title: (a ? a[1] : t) || `Track ${out.length + 1}`, artist: a ? a[2] : ''});
  }
  if (!/[\u1780-\u17ff]/.test(out.map(t => t.title).join('')) && out.filter(t => t.artist).length <= out.length / 2)
    for (const t of out)
      if (t.artist) {
        t.title += ` (${t.artist})`;
        t.artist = '';
      } // foreign lists: "So Easy (To Fall In Love)" is all title, unless most lines name a singer
  return out.sort((a, b) => a.s - b.s).filter((t, i, l) => !i || t.s > l[i - 1].s);
}
/* The album and the singer in a foreign video's or playlist's title, without "full album", "playlist", years, signs and the like */
export function albumName(raw, channel = '') {
  const same = x => x.toLowerCase().replace(/\s*-\s*topic$|official|vevo|[^\p{L}\d]/gu, ''),
    tidy = x =>
      x
        .replace(/["“”]/g, '')
        .replace(/^[\s\-–—~|•:,.+]+|[\s\-–—~|•:,+]+$|\s\.+$/g, '')
        .replace(/\s+/g, ' ');
  const NOISE =
    /\b(?:full|complete|entire)\s+(?:\w+\s+)?(?:album|playlist|collection|concert|lp)s?\b(?:\s*#?\d{1,4}\b)?|\b[áa]lbum completo\b|^\W*playlists?\b|\bplaylists?\b(?:\s+(?:song|updated))*(?:\s+(?:19|20)\d\d)?\W*$|\s[-–]\s*(?:19|20)\d\d\W*$|\b(?:HD|HQ|4K)(?:\s+quality)?\b|\bnon[- ]?stop\b|\bofficial\s+(?:music\s+)?(?:video|audio)\b|\b(?:full\s+)?lyrics?(?:\s+video)?\b|\bvisuali[sz]er\b|[#@]\S+/gi;
  const t = raw
    .replace(/[˚⋆ツ♡]/g, ' ')
    .normalize('NFKD')
    .replace(/[\u0323-\u0333\u200b-\u200f\ufe0f\ufeff]/g, '')
    .normalize('NFC')
    .replace(/[\p{Extended_Pictographic}\u2600-\u27bf♩-♯｡]/gu, ' ')
    .replace(/[([【{][^()[\]【】{}]*[)\]】}](?:\s*(?:19|20)\d\d\b)?/g, m =>
      m.search(NOISE) > 0 || /playlist/i.test(m) || /\b(?:19|20)\d\d\b/.test(m) ? ' ' : m
    );
  let p = t
    .replace(NOISE, ' ')
    .split(/\s+[-–—~•]+\s+|\s*[|│ㅣ]\s*|\s+II\s+/)
    .map(x => tidy(x.replace(NOISE, ' ')))
    .filter(x => /[\p{L}\d]/u.test(x));
  if (p.length > 1 && /^album$/i.test(p[0])) p.shift();
  if (p.length === 1 && /^[^:]{3,40}:\s/.test(p[0])) p = p[0].split(/:\s+(.*)/).slice(0, 2);
  if (!p.length) return {title: raw.trim(), artist: ''};
  const HITS = /\b(?:greatest|best|top|all[- ]time)\b/i,
    [a, b] = p;
  if (p.some(x => HITS.test(x))) {
    // a collection: the singer stands after "the best of" or before "greatest hits", else in the other part
    const lean = x => tidy((x || '').replace(/\b(?:19|20)\d\d\b(?:\s+mix\b)?|\bplaylist\b|^the$/gi, '')),
      of = x => lean(x.match(/^(?:the\s+)?(?:very\s+)?best\b(?:\s+\w+)?\s+of\s+(?!all\b)(.{2,40})$/i)?.[1]),
      front = x =>
        /^(?:the\s+)?(?:very\s+)?best\b/i.test(x)
          ? ''
          : lean(x.match(/^(.{2,40}?)\s+(?:the\s+)?(?:very\s+)?(?:greatest|best|top|all[- ]time)\b/i)?.[1]);
    const n = p.map(of).find(Boolean) || p.map(front).find(Boolean) || lean(p.find(x => !HITS.test(x)));
    return n ? {title: /hits/i.test(raw) ? 'Greatest Hits' : 'Best Songs', artist: n} : {title: a, artist: ''};
  }
  if (!b) {
    const q = t.match(/^\s*([^"“]{3,40}?)\s*["“]([^"”]+)["”]/);
    return q ? {title: tidy(q[2]), artist: tidy(q[1])} : {title: a, artist: ''};
  }
  return channel && same(channel) === same(b) ? {title: a, artist: b} : {title: b, artist: a};
}
/* One song's name from its own video's title: without the singer in front and the "(Official Video)" behind */
export function songName(raw, who = '') {
  const t = raw.replace(/\s*[([](?:[^()[\]]*\b(?:official|lyrics?|audio|video|visuali[sz]er|HD|HQ|4K)\b[^()[\]]*)[)\]]/gi, '').trim(),
    cut = t.search(/\s[-–—|]\s/);
  return (who && cut > 0 && t.slice(0, cut).toLowerCase().includes(who.toLowerCase()) ? t.slice(cut + 3) : t).trim() || raw;
}
/* Every song video in a pasted text, each once; and singer and title from a single song's own video title */
export function videoIds(text) {
  return [...String(text).matchAll(/(?:[?&]v=|youtu\.be\/|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})(?![\w-])/g)]
    .map(m => m[1])
    .filter((v, i, l) => l.indexOf(v) === i);
}
export function songOf(raw, author = '') {
  const who = author.replace(/\s*-\s*Topic$|\s*VEVO$|\s+Official$/i, '').trim(),
    flat = x => x.toLowerCase().replace(/[^\p{L}\d]/gu, ''),
    t =
      raw
        .replace(/\s*[([](?:[^()[\]]*\b(?:official|lyrics?|audio|video|visuali[sz]er|HD|HQ|4K|M\/?V)\b[^()[\]]*)[)\]]/gi, '')
        .replace(/\s*[|]\s*official.*$/i, '')
        .trim() || raw;
  if (/-\s*Topic$/.test(author)) return {title: t, artist: who};
  const p = t.split(/\s+[-–—|]\s+/).filter(Boolean);
  if (p.length < 2) return {title: t, artist: who};
  return flat(p[p.length - 1]) === flat(who)
    ? {title: p.slice(0, -1).join(' - '), artist: p[p.length - 1]}
    : {title: p.slice(1).join(' - '), artist: p[0]};
}
export function parseCredits(text) {
  // "Composer: name" lines, in English or Khmer
  const c = {};
  for (const l of String(text || '')
    .replace(/[\u200b\ufeff]/g, '')
    .split('\n')) {
    const f = l.match(/^\s*ផលិតកម្ម\s*(?!ទាំង)([^:៖]{2,50})$/);
    if (f) c.label ||= f[1].trim();
    const m = l.match(/^\s*([^:៖]{2,40}?)\s*[:៖]\s*(\S.*)$/);
    if (!m) continue;
    if (/^\s*album\s*$/i.test(m[1])) c.album ||= m[2].replace(/^#|\s*\([^()]*\)\s*$/g, '').trim();
    else if (!c.composer && /និពន្ធ|compos|written by|lyric|songwriter/i.test(m[1])) c.composer = m[2].trim();
    else if (!c.arranger && /សម្រួល|arrang/i.test(m[1])) c.arranger = m[2].trim();
  }
  return c;
}
export function fmtDate(d) {
  const m = String(d || '').match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  if (!m) return String(d || '');
  return new Date(+m[1], m[2] - 1, +m[3]).toLocaleDateString(undefined, {year: 'numeric', month: 'long', day: 'numeric'});
}
/* A number key of the CD player, after `typed` (the digit waiting, or ''), on a disc of `n` songs. A string: wait for a second digit; a number: that was the song (0: none, above n: not on this disc) */
export const keyIn = (typed, digit, n) => {
  const v = +(typed + digit);
  return !typed && (!v || v * 10 <= n) ? String(digit) : v;
};
