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

function all(o, key, out = []) { // every value under this name
  if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === key) out.push(v); all(v, key, out); }
  return out;
}

async function playlist(id) { // its first 100 videos, as server.py does
  const page = await (await fetch(`https://www.youtube.com/playlist?list=${id}&hl=en`, {headers: {'User-Agent': 'Mozilla/5.0', 'Accept-Language': 'en'}, signal: AbortSignal.timeout(8000)})).text(), data = objectAfter(page, /ytInitialData\s*=\s*(?=\{)/) || {};
  const songs = all(data, 'lockupViewModel').map(v => ({v: v.contentId, title: v.metadata?.lockupMetadataViewModel?.title?.content || '', author: all(v, 'metadataParts').flat().find(x => x.text)?.text.content || '', ok: v.contentType === 'LOCKUP_CONTENT_TYPE_VIDEO', len: (all(v, 'thumbnailBadgeViewModel').map(b => b.text).find(t => /^[\d:]+$/.test(t)) || '').split(':').reduce((a, n) => a * 60 + +n, 0)}));
  const owner = all(data.header, 'avatarStackViewModel').find(s => s.text)?.text.content || '';
  return {title: all(data, 'playlistMetadataRenderer')[0]?.title || '', author: owner.replace(/^by /, ''), songs: songs.filter(s => s.ok && s.len).map(({ok, ...s}) => s)};
}

async function official(id) { // Google's own service, with the site owner's key; YouTube gives servers no descriptions without it
  const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails&id=${id}`, {headers: {'X-Goog-Api-Key': process.env.YOUTUBE_API_KEY.trim()}, signal: AbortSignal.timeout(6000)});
  if (!r.ok) throw Error('YouTube key: ' + r.status + ' ' + ((await r.json().catch(() => ({}))).error?.errors?.[0]?.reason || ''));
  const v = (await r.json()).items?.[0]; if (!v) return null; const [, d, h, m, sec] = v.contentDetails?.duration?.match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/) || [];
  return {title: v.snippet.title, author: v.snippet.channelTitle, length: (+d || 0) * 86400 + (+h || 0) * 3600 + (+m || 0) * 60 + (+sec || 0), description: v.snippet.description, date: v.snippet.publishedAt.slice(0, 10)};
}

module.exports = async (req, res) => {
  const list = String(req.query.list || '');
  if (list) {
    if (!/^[\w-]{12,64}$/.test(list)) return res.status(400).json({error: 'Not a playlist id'});
    const p = await playlist(list).catch(() => ({songs: []})); res.setHeader('Cache-Control', p.songs.length ? 's-maxage=3600' : 'no-store'); return res.status(p.songs.length ? 200 : 502).json(p);
  }
  const id = String(req.query.id || '');
  if (!/^[\w-]{11}$/.test(id)) return res.status(400).json({error: 'Not a video id'});
  if (process.env.YOUTUBE_API_KEY) try { const v = await official(id); if (v) { res.setHeader('Cache-Control', 's-maxage=86400'); return res.status(200).json(v); } } catch (e) { console.warn(e.message); /* the ways below still give the title */ }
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
