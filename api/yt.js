// Website helper (Vercel): a YouTube video's public title, channel, date, length and description. server.py does the same on a PC.
function objectAfter(text, mark) { // reads the one JSON object that starts right after the mark
  const m = mark.exec(text); if (!m) return null;
  const start = m.index + m[0].length;
  for (let i = start, depth = 0, quoted = false; i < text.length; i++) {
    const c = text[i];
    if (quoted) { if (c === '\\') i++; else if (c === '"') quoted = false; }
    else if (c === '"') quoted = true;
    else if (c === '{') depth++;
    else if (c === '}' && !--depth) return JSON.parse(text.slice(start, i + 1));
  }
  return null;
}

function find(o, key) { // the first value under this name, however deep
  if (!o || typeof o !== 'object') return null;
  if (o[key]) return o[key];
  for (const v of Object.values(o)) { const f = find(v, key); if (f) return f; }
  return null;
}

module.exports = async (req, res) => {
  const id = String(req.query.id || '');
  if (!/^[\w-]{11}$/.test(id)) return res.status(400).json({error: 'Not a video id'});
  const info = {title: '', author: '', length: 0, description: '', date: ''};
  try {
    const page = await (await fetch(`https://www.youtube.com/watch?v=${id}&hl=en`, {headers: {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en'}, signal: AbortSignal.timeout(7000)})).text();
    const v = objectAfter(page, /ytInitialPlayerResponse\s*=\s*(?=\{)/)?.videoDetails;
    if (v) Object.assign(info, {title: v.title || '', author: v.author || '', length: +v.lengthSeconds || 0, description: v.shortDescription || ''});
    if (!info.description) { // servers often get the page without the player's details; the description box below the video has them too
      const box = find(objectAfter(page, /ytInitialData\s*=\s*(?=\{)/), 'videoSecondaryInfoRenderer') || {}, top = find(objectAfter(page, /ytInitialData\s*=\s*(?=\{)/), 'videoPrimaryInfoRenderer') || {};
      info.description = box.attributedDescription?.content || ''; info.title ||= (top.title?.runs || []).map(r => r.text).join(''); info.author ||= box.owner?.videoOwnerRenderer?.title?.runs?.[0]?.text || '';
      const day = new Date((top.dateText?.simpleText || '').replace(/^\D+(?=[A-Z][a-z]{2} \d)/, '') + ' UTC'); if (!isNaN(day)) info.date = day.toISOString().slice(0, 10);
    }
    info.date ||= (page.match(/"publishDate":"([^"]+)"/)?.[1] || '').slice(0, 10);
  } catch { /* the shorter answer below still works */ }
  if (!info.title) { // YouTube sometimes turns servers away from the full page
    try { const o = await (await fetch(`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`, {signal: AbortSignal.timeout(2500)})).json(); info.title = o.title || ''; info.author = o.author_name || ''; } catch { /* the player fills in the rest */ }
  }
  res.setHeader('Cache-Control', info.description ? 's-maxage=86400' : 'no-store');
  res.status(info.title ? 200 : 502).json(info);
};
