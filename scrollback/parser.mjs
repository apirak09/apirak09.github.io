/** Parse only TikTok video collections; never treat arbitrary export links as videos. */
const VIDEO_HOSTS = new Set(['tiktok.com', 'www.tiktok.com', 'm.tiktok.com', 'tiktokv.com', 'www.tiktokv.com']);
const MAX_ROWS = 200_000;
const SECTIONS = [
  { section: 'Favorite Videos', list: 'FavoriteVideoList', source: 'favorites' },
  { section: 'Like List', list: 'ItemFavoriteList', source: 'likes' },
  { section: 'Like List', list: 'LikeList', source: 'likes' },
];

export class TikTokImportError extends Error {
  constructor(message) { super(message); this.name = 'TikTokImportError'; }
}

export function normalizeTikTokUrl(value) {
  if (typeof value !== 'string' || value.length > 4096) return null;
  let parsed;
  try { parsed = new URL(value.trim()); } catch { return null; }
  if (!['https:', 'http:'].includes(parsed.protocol) || parsed.username || parsed.password || parsed.port || !VIDEO_HOSTS.has(parsed.hostname.toLowerCase())) return null;
  const match = parsed.pathname.match(/^\/(?:@[^/]+\/video|share\/video|video)\/(\d{15,25})\/?$/)
    || parsed.pathname.match(/^\/v\/(\d{15,25})\.html$/);
  if (!match) return null;
  const id = match[1];
  // Preserve IDs as strings: current TikTok IDs exceed Number.MAX_SAFE_INTEGER.
  return { id, url: `https://www.tiktok.com/@_/video/${id}`, originalUrl: `https://${parsed.hostname}${parsed.pathname}` };
}

function readCaseInsensitive(object, name) {
  if (!object || typeof object !== 'object' || Array.isArray(object)) return undefined;
  const key = Object.keys(object).find(key => key.toLowerCase() === name.toLowerCase());
  return key === undefined ? undefined : object[key];
}

function normalizeExportDate(value) {
  if (typeof value !== 'string') return null;
  const match = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(Z|[+-]\d{2}:\d{2})?$/);
  if (!match) return null;
  const [,year,month,day,hour,minute,second,zone = ''] = match;
  const components = [year,month,day,hour,minute,second].map(Number);
  const check = new Date(Date.UTC(components[0],components[1]-1,components[2],components[3],components[4],components[5]));
  if (components[0] < 2000 || components[0] > 2100 || check.getUTCFullYear() !== components[0] || check.getUTCMonth()+1 !== components[1] || check.getUTCDate() !== components[2] || check.getUTCHours() !== components[3] || check.getUTCMinutes() !== components[4] || check.getUTCSeconds() !== components[5]) return null;
  if (zone && zone !== 'Z' && (+zone.slice(1,3)>23 || +zone.slice(4,6)>59)) return null;
  // TikTok's export normally omits a timezone. Preserve that uncertainty.
  return `${year}-${month}-${day}T${hour}:${minute}:${second}${zone}`;
}

export function parseTikTokExport(input) {
  let data = input;
  if (typeof input === 'string') {
    if (input.length > 100 * 1024 * 1024) throw new TikTokImportError('This file is too large. Choose a TikTok JSON export smaller than 100 MB.');
    try { data = JSON.parse(input.replace(/^\uFEFF/, '')); }
    catch { throw new TikTokImportError('This file is not valid JSON. Choose the JSON file from your TikTok data download.'); }
  }
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new TikTokImportError('Choose a TikTok data export containing Favorite Videos or Like List.');
  const root = readCaseInsensitive(data, 'Likes and Favorites') || readCaseInsensitive(data, 'Activity') || data;
  const videos = new Map();
  let recognizedLists = 0, totalRows = 0, invalidRows = 0, invalidDates = 0;
  const sourceCounts = { favorites: 0, likes: 0 };
  const seenLists = new Set();
  for (const {section, list, source} of SECTIONS) {
    const container = readCaseInsensitive(root, section);
    const rows = readCaseInsensitive(container, list);
    if (!Array.isArray(rows) || seenLists.has(rows)) continue;
    seenLists.add(rows); recognizedLists++;
    totalRows += rows.length;
    if (totalRows > MAX_ROWS) throw new TikTokImportError('This export has more than 200,000 entries. Import a smaller TikTok export.');
    for (const row of rows) {
      const normalized = normalizeTikTokUrl(readCaseInsensitive(row, 'Link'));
      if (!normalized) { invalidRows++; continue; }
      sourceCounts[source]++;
      const date = normalizeExportDate(readCaseInsensitive(row, 'Date'));
      if (!date) invalidDates++;
      const existing = videos.get(normalized.id) || {...normalized, sources: [], likedAt: null, favoritedAt: null, savedAt: null};
      if (!existing.sources.includes(source)) existing.sources.push(source);
      const field = source === 'likes' ? 'likedAt' : 'favoritedAt';
      if (date && (!existing[field] || date > existing[field])) existing[field] = date;
      if (date && (!existing.savedAt || date > existing.savedAt)) existing.savedAt = date;
      videos.set(normalized.id, existing);
    }
  }
  if (!recognizedLists) throw new TikTokImportError('No Favorite Videos or Like List found. Download your TikTok data in JSON format and try again.');
  const result = [...videos.values()].sort((a,b) => (b.savedAt || '').localeCompare(a.savedAt || '') || b.id.localeCompare(a.id));
  const warnings = [];
  if (invalidRows) warnings.push(`${invalidRows} entries without a valid TikTok video link were skipped.`);
  if (invalidDates) warnings.push(`${invalidDates} entries have no recognized date. Their video links were kept.`);
  return {
    videos: result,
    counts: { totalRows, uniqueVideos: result.length, favorites: sourceCounts.favorites, likes: sourceCounts.likes, duplicateRows: totalRows - invalidRows - result.length, invalidRows, invalidDates },
    warnings,
  };
}
