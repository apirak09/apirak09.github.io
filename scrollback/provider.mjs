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

const MAX_RETRY_AFTER = 5 * 60 * 1000;

function safeErrorMessage(value, fallback = 'Cover lookup failed.') {
  const message = String(value || fallback)
    .replace(/https?:\/\/[^\s<>]+/gi, '[video link]')
    .replace(/\b\d{15,25}\b/g, '[video ID]')
    .replace(/[\u0000-\u001f\u007f]+/g, ' ')
    .replace(/\s+/g, ' ').trim();
  return (message || fallback).slice(0, 200);
}

function providerError(message, kind, extra = {}) {
  return Object.assign(new Error(safeErrorMessage(message)), {
    name: kind === 'cancelled' ? 'AbortError' : 'Error',
    kind, rateLimited: kind === 'rate-limit', lookupMiss: kind === 'lookup-miss',
    retryAfterMs: 0, timeout: kind === 'timeout', cancelled: kind === 'cancelled',
    retryable: !['cancelled', 'invalid-id'].includes(kind)
  }, extra);
}

function rateLimitMessage(message) {
  return /\brate[\s-]*limit(?:ed|ing|s)?\b|\btoo many (?:requests|queries|attempts)\b|\btoo\s+frequent\s+(?:requests?|queries|access)\b|\b(?:requests?|queries|access)\s+(?:are\s+)?too\s+frequent\b|\b(?:request|access)\s+frequency\s+(?:is\s+)?too\s+high\b|\b(?:api|request)\s+(?:rate\s+)?limit\b/i.test(message);
}

function lookupMissMessage(message) {
  return /\burl\s+pars(?:e|ing)?\b|\bpars(?:e|ing|ed)\b.{0,35}\b(?:url|video)\b|\b(?:url|video)\b.{0,35}\bpars(?:e|ing|ed)\b|\b(?:unable|failed|could not|can't|cannot)\s+to\s+(?:resolve|find)\s+(?:this\s+|the\s+)?(?:url|link)\b|\bno\s+(?:video\s+)?(?:data|result|information)\s+(?:was\s+)?found\b|\b(?:video\s+)?lookup\s+(?:miss|failed)\b/i.test(message);
}

function retryAfterDelay(value, now = Date.now()) {
  if (typeof value !== 'string' || !value.trim()) return 0;
  const text = value.trim();
  const delay = /^\d+(?:\.\d+)?$/.test(text) ? Number(text) * 1000 : Date.parse(text) - now;
  return Number.isFinite(delay) ? Math.min(MAX_RETRY_AFTER, Math.max(0, delay)) : 0;
}

export function interpretTikwm(json, id, now = Date.now()) {
  if (!json || typeof json !== 'object') throw providerError('The cover service returned an invalid response.', 'service');
  if (Number(json.code) !== 0) {
    const message = String(json.msg || json.message || 'Cover lookup failed');
    if (explicitlyUnavailable(message)) return { status: 'unavailable', checkedAt: now, reason: 'The provider reports this video is private, deleted, or unavailable.' };
    // A lookup miss may concern this video alone. Do not treat several missing
    // videos as proof that the whole service is down.
    throw providerError(message, rateLimitMessage(message) ? 'rate-limit' : lookupMissMessage(message) ? 'lookup-miss' : 'service');
  }
  const data = json.data;
  if (!data || typeof data !== 'object') throw providerError('The cover service returned no video information.', 'lookup-miss');
  // TikWM's id may be its own database id. aweme_id is the original TikTok id.
  if (data.aweme_id && String(data.aweme_id) !== id) throw providerError('The cover service returned a different video.', 'lookup-miss');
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
  if (!/^\d{15,25}$/.test(id)) throw providerError('Invalid TikTok video ID.', 'invalid-id');
  const controller = new AbortController();
  let timedOut = false;
  let response;
  let retryAfterMs = 0;
  const relay = () => controller.abort();
  signal?.addEventListener('abort', relay, { once: true });
  if (signal?.aborted) controller.abort();
  const timeout = setTimeout(() => { timedOut = true; controller.abort(); }, 12000);
  try {
    if (controller.signal.aborted) throw providerError('Cover lookup cancelled.', 'cancelled');
    response = await fetcher(`https://www.tikwm.com/api/?url=${encodeURIComponent(videoURL(id))}`, {
      signal: controller.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store'
    });
    retryAfterMs = retryAfterDelay(response.headers?.get?.('Retry-After'));
    if (!response.ok) {
      const kind = response.status === 429 ? 'rate-limit' : response.status === 403 ? 'blocked' : 'service';
      throw providerError(`Cover service returned HTTP ${response.status}.`, kind);
    }
    const json = await response.json();
    if (controller.signal.aborted) throw providerError('Cover lookup interrupted.', 'cancelled');
    return interpretTikwm(json, id);
  } catch (error) {
    const extra = { retryAfterMs };
    if (Number.isFinite(response?.status)) extra.httpStatus = response.status;
    // The caller's stop/pause always wins over a coincident local deadline.
    if (signal?.aborted) throw providerError('Cover lookup cancelled.', 'cancelled', extra);
    if (timedOut) throw providerError('The cover lookup timed out. Try again.', 'timeout', extra);
    if (error?.kind) {
      error.message = safeErrorMessage(error.message);
      throw Object.assign(error, extra);
    }
    throw providerError(error?.message || (response ? 'The cover service returned an unreadable response.' : 'Could not connect to the cover service. Try again.'), response ? 'service' : 'network', extra);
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
