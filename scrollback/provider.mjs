// Covers are resolved on the visitor's device; the export is never uploaded.
export const COVER_TTL = 6 * 60 * 60 * 1000;
export const UNAVAILABLE_TTL = 24 * 60 * 60 * 1000;
export const videoURL = id => `https://www.tiktok.com/@_/video/${id}`;
export const shareURL = id => `https://www.tiktok.com/player/v1/${id}?autoplay=0&loop=0&description=1&music_info=1`;

export function safeImageURL(value) {
  if (typeof value !== 'string' || value.length > 4096) return '';
  try {
    const url = new URL(value, 'https://www.tikwm.com/');
    if (url.protocol !== 'https:' || url.username || url.password) return '';
    // Allow only the image CDNs used by the selected providers.
    const host = url.hostname.toLowerCase();
    if (!['tikwm.com', 'tiktokcdn.com', 'tiktokcdn-us.com', 'tiktokcdn-eu.com', 'tiktokcdn-eu.net', 'tiktok.com', 'byteoversea.com', 'ibytedtos.com', 'muscdn.com', 'ibyteimg.com'].some(domain => host === domain || host.endsWith('.' + domain))) return '';
    return url.href;
  } catch { return ''; }
}

export function explicitlyUnavailable(message) {
  return /(?:video|post|aweme|item).{0,35}(?:has been deleted|was deleted|is deleted|is private|not found|does not exist|doesn't exist|is unavailable|is not available)|(?:private|deleted|removed)\s+(?:video|post)|couldn.t find this video/i.test(String(message));
}

export function interpretTikwm(json, id, now = Date.now()) {
  if (!json || typeof json !== 'object') throw new Error('The cover service returned an invalid response.');
  if (Number(json.code) !== 0) {
    const message = String(json.msg || json.message || 'Cover lookup failed');
    if (explicitlyUnavailable(message)) return { status: 'unavailable', checkedAt: now, reason: 'The provider reports this video is private, deleted, or unavailable.' };
    const error = new Error(message);
    error.rateLimited = /rate|limit|frequent|too many/i.test(message);
    // A lookup miss may concern this video alone. Do not treat several missing
    // videos as proof that the whole service is down.
    error.lookupMiss = /url parsing|parse.*(?:url|video)|(?:url|video).*pars/i.test(message);
    throw error;
  }
  const data = json.data;
  if (!data || typeof data !== 'object') throw new Error('The cover service returned no video information.');
  // TikWM's id may be its own database id. aweme_id is the original TikTok id.
  if (data.aweme_id && String(data.aweme_id) !== id) throw new Error('The cover service returned a different video.');
  const cover = safeImageURL(data.cover || data.origin_cover || data.images?.[0]);
  return {
    status: cover ? 'resolved' : 'no-cover', checkedAt: now, cover,
    title: String(data.title || '').slice(0, 1000),
    author: String(data.author?.unique_id || data.author?.nickname || '').slice(0, 100),
    duration: Math.max(0, Math.min(86400, Number(data.duration) || 0)),
    reason: cover ? '' : 'Video information loaded, but no cover is available.'
  };
}

export async function resolveVideo(id, { signal, fetcher = fetch } = {}) {
  if (!/^\d{15,25}$/.test(id)) throw new Error('Invalid TikTok video ID.');
  const controller = new AbortController();
  const relay = () => controller.abort();
  signal?.addEventListener('abort', relay, { once: true });
  if (signal?.aborted) controller.abort();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetcher(`https://www.tikwm.com/api/?url=${encodeURIComponent(videoURL(id))}`, {
      signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store'
    });
    if (!response.ok) {
      const error = new Error(`Cover service returned HTTP ${response.status}.`);
      error.rateLimited = [403, 429].includes(response.status);
      throw error;
    }
    return interpretTikwm(await response.json(), id);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', relay);
  }
}

export function checkImage(url, { signal, timeout = 14000 } = {}) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.referrerPolicy = 'no-referrer';
    let timer;
    const cleanup = () => { clearTimeout(timer); img.onload = img.onerror = null; signal?.removeEventListener('abort', abort); };
    const abort = () => { cleanup(); img.src = ''; reject(new DOMException('Aborted', 'AbortError')); };
    if (signal?.aborted) return abort();
    img.onload = () => { cleanup(); resolve(img.naturalWidth > 1 && img.naturalHeight > 1); };
    img.onerror = () => { cleanup(); resolve(false); };
    signal?.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => { cleanup(); img.src = ''; resolve(false); }, timeout);
    img.src = url;
  });
}

export function playerErrorStatus(message) {
  return message?.['x-tiktok-player'] === true && message.type === 'onPlayerError' && Number(message.value?.errorCode) === 1001 ? 'unavailable' : null;
}
