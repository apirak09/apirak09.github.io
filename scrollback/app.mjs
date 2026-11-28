import { parseTikTokExport } from './parser.mjs';
import { resolveVideo, checkImage, videoURL, shareURL, playerErrorStatus, COVER_TTL, UNAVAILABLE_TTL } from './provider.mjs?v=backoff-2';
import { loadArchive, saveArchive, clearArchive } from './storage.mjs';
import { runQueue } from './queue.mjs?v=backoff-2';

const $ = id => document.getElementById(id);
const PAGE_SIZE = 24;
const batchLimit = () => $('batchSizeSelect').value === 'all' ? Infinity : Number($('batchSizeSelect').value) || 300;
const parallelLimit = () => Number($('concurrencySelect').value) || 4;
let videos = [], records = {}, imported = false, demo = false, collection = 'all', page = 1;
let running = false, controller, epoch = 0, persistTimer, toastTimer, selectedId = '', storageWarning = false;
let checked = 0, planned = 0, activeLoads = 0, pauseReason = '', scanPromise = Promise.resolve(), preferences = {}, renderTimer;
let waitUntil = 0, waitReason = '', cooldownTimer, serviceIntervalMs = 1500;
const cardCache = new Map();
const labels = { all: 'Your library', likes: 'Liked videos', favorites: 'Favorites' };
const dateOf = v => (collection === 'likes' ? v.likedAt : collection === 'favorites' ? v.favoritedAt : v.savedAt) || '';
const readableDate = value => {
  if (!value) return 'Date not in export';
  const [year, month, day] = value.slice(0, 10).split('-').map(Number);
  return new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' }).format(new Date(Date.UTC(year, month - 1, day)));
};
const make = (tag, className, text) => { const el = document.createElement(tag); if (className) el.className = className; if (text !== undefined) el.textContent = text; return el; };
function icon(name) { const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('aria-hidden', 'true'); const use = document.createElementNS('http://www.w3.org/2000/svg', 'use'); use.setAttribute('href', 'icons.svg#' + name); svg.append(use); return svg; }
function announce(message) { $('toast').hidden = false; $('toast').textContent = message; $('toast').classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').classList.remove('show'); $('toast').hidden = true; }, 6500); }
function localFailure() { if (!storageWarning) { storageWarning = true; announce('Browser storage is unavailable. Keep this tab open; you may need to import again next time.'); } }
function snapshot() { return { version: 1, videos, records, imported, backoff: waitUntil > Date.now() ? { until: waitUntil, reason: waitReason, intervalMs: serviceIntervalMs } : null, preferences: { collection, sort: $('sortSelect').value, year: $('yearSelect').value, month: $('monthSelect').value, availability: $('availabilitySelect').value, batchSize: $('batchSizeSelect').value, concurrency: $('concurrencySelect').value } }; }
function persist() {
  if (demo || persistTimer) return;
  // A throttle saves progress during continuous parallel completions. A debounce
  // could postpone every save until a large batch had completely finished.
  persistTimer = setTimeout(() => { persistTimer = null; saveArchive(snapshot()).catch(localFailure); }, 1100);
}
function scheduleRender() { if (!renderTimer) renderTimer = setTimeout(() => { renderTimer = null; render(); }, 100); }
function recordFor(id) { return records[id] || { status: 'pending' }; }
function scopeVideos() {
  const search = $('searchInput').value.trim().toLocaleLowerCase();
  const year = $('yearSelect').value, month = $('monthSelect').value;
  return videos.filter(v => {
    if (collection !== 'all' && !v.sources.includes(collection)) return false;
    const date = dateOf(v);
    if (year !== 'all' && date.slice(0, 4) !== year) return false;
    if (month !== 'all' && date.slice(5, 7) !== month) return false;
    const r = recordFor(v.id);
    return !search || `${r.title || ''} ${r.author || ''} ${v.id} ${date}`.toLocaleLowerCase().includes(search);
  }).sort((a, b) => {
    const order = dateOf(b).localeCompare(dateOf(a)) || b.id.localeCompare(a.id);
    return $('sortSelect').value === 'oldest' ? -order : order;
  });
}
function availableVideos(scope) {
  const mode = $('availabilitySelect').value;
  return scope.filter(v => {
    const s = recordFor(v.id).status;
    if (mode === 'covers') return s === 'ready';
    if (mode === 'pending') return ['pending', 'retry', 'no-cover'].includes(s);
    if (mode === 'unavailable') return ['unavailable', 'hidden'].includes(s);
    return true;
  });
}
function years() {
  const before = $('yearSelect').value;
  const years = [...new Set(videos.filter(v => collection === 'all' || v.sources.includes(collection)).map(dateOf).filter(Boolean).map(d => d.slice(0, 4)))].sort().reverse();
  $('yearSelect').replaceChildren(new Option('All years', 'all'), ...years.map(y => new Option(y, y)));
  if (years.includes(before)) $('yearSelect').value = before;
}
function statusText(r) {
  return { ready: 'Cover loaded', pending: 'Not checked yet', retry: 'Could not check · retry', 'no-cover': 'Cover could not load', unavailable: 'Unavailable on TikTok', hidden: 'Hidden by you' }[r.status] || 'Not checked yet';
}
function card(v) {
  const r = recordFor(v.id), date = dateOf(v);
  const stamp = JSON.stringify([r.status, r.cover, r.title, r.author, date, r.openedAt, v.sources]);
  const previous = cardCache.get(v.id);
  if (previous?.stamp === stamp) return previous.element;
  const article = make('article', 'video-card'); article.dataset.id = v.id;
  const button = make('button', 'cover-button'); button.type = 'button';
  button.setAttribute('aria-label', `View ${r.title || 'TikTok video'}${r.author ? ' by ' + r.author : ''}`);
  if (r.status === 'ready') {
    const img = make('img'); img.alt = r.title ? `Cover: ${r.title.slice(0, 150)}` : 'TikTok video cover';
    img.width = 360; img.height = 480; img.loading = 'lazy'; img.decoding = 'async'; img.referrerPolicy = 'no-referrer';
    img.onerror = () => {
      if (records[v.id]?.cover === r.cover && records[v.id]?.status === 'ready') {
        records[v.id] = { ...r, status: 'no-cover', reason: 'The cover image expired or could not load.' };
        cardCache.delete(v.id); persist(); render();
      }
    };
    img.src = r.cover; button.append(img);
    const play = make('span', 'card-play'); play.setAttribute('aria-hidden', 'true'); play.append(icon('play')); button.append(play);
  } else {
    const placeholder = make('div', 'card-placeholder');
    const symbol = make('span', 'placeholder-symbol'); symbol.append(icon('image'));
    placeholder.append(symbol, make('span', '', statusText(r)));
    button.append(placeholder);
  }
  const badges = make('span', 'card-badges');
  if (v.sources.includes('favorites')) badges.append(make('span', 'card-badge', 'Favorite'));
  if (r.openedAt) badges.append(make('span', 'card-badge', 'Opened'));
  if (r.duration) badges.append(make('span', 'card-badge duration', `${Math.floor(r.duration / 60)}:${String(Math.floor(r.duration % 60)).padStart(2, '0')}`));
  button.append(badges); button.onclick = () => openVideo(v.id);
  const meta = make('div', 'card-meta');
  meta.append(make('p', 'card-title', r.title || (r.status === 'ready' ? 'A saved moment' : statusText(r))));
  if (r.author) meta.append(make('p', 'card-author', '@' + r.author.replace(/^@/, '')));
  const time = make('time', 'card-date', readableDate(date)); if (date) time.dateTime = date; meta.append(time);
  article.append(button, meta); cardCache.set(v.id, { stamp, element: article }); return article;
}
function render() {
  $('emptyState').hidden = imported; $('librarySection').hidden = !imported;
  $('totalCount').textContent = videos.length.toLocaleString();
  $('likesCount').textContent = videos.filter(v => v.sources.includes('likes')).length.toLocaleString();
  $('favoritesCount').textContent = videos.filter(v => v.sources.includes('favorites')).length.toLocaleString();
  document.querySelectorAll('[data-collection]').forEach(button => {
    const active = button.dataset.collection === collection;
    button.classList.toggle('active', active); button.setAttribute('aria-current', active ? 'page' : 'false');
  });
  $('libraryTitle').textContent = labels[collection];
  $('librarySubtitle').textContent = demo ? 'DEMO · Public TikTok examples. Your personal library is untouched.' : 'The videos you saved. Ready to find again.';
  $('demoBadge').hidden = !demo;
  const scope = scopeVideos(), filtered = availableVideos(scope);
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)); page = Math.min(page, totalPages);
  $('visibleCount').textContent = `${filtered.length.toLocaleString()} ${$('availabilitySelect').value === 'covers' ? 'with covers' : 'videos'} · ${scope.length.toLocaleString()} in this view`;
  $('resultLabel').textContent = '';
  document.querySelector('.cover-label').textContent = $('availabilitySelect').value === 'covers' ? 'Loaded covers only' : 'All checks are kept for retry';
  $('pageLabel').textContent = `Page ${page} of ${totalPages}`;
  $('pagePrev').disabled = page === 1; $('pageNext').disabled = page >= totalPages;
  $('scanBtn').disabled = running || !scope.some(v => { const r = recordFor(v.id); return r.status === 'pending' || (r.status === 'retry' && r.errorKind !== 'lookup-miss' && (!r.nextRetryAt || r.nextRetryAt <= Date.now())); });
  $('scanBtn').textContent = batchLimit() === Infinity ? 'Load all remaining covers' : `Load next ${batchLimit()} covers`;
  $('scanBtn').hidden = running;
  $('pauseBtn').hidden = !running;
  $('batchSizeSelect').disabled = running; $('concurrencySelect').disabled = running;
  $('retryBtn').disabled = running || !scope.some(v => ['retry', 'no-cover', 'unavailable'].includes(recordFor(v.id).status));
  $('scanProgress').max = Math.max(1, planned); $('scanProgress').value = checked;
  $('scanProgress').hidden = !running;
  const counts = scope.reduce((a, v) => { const status = recordFor(v.id).status; a[status] = (a[status] || 0) + 1; return a; }, {});
  const report = `${counts.ready || 0} covers · ${(counts.unavailable || 0) + (counts.hidden || 0)} hidden · ${(counts.retry || 0) + (counts['no-cover'] || 0)} retry · ${counts.pending || 0} unchecked`;
  const remainingSeconds = Math.max(0, Math.ceil((waitUntil - Date.now()) / 1000));
  const cooldown = remainingSeconds ? `${waitReason || 'Waiting for the cover service'}. Retrying automatically in ${remainingSeconds}s. ` : '';
  $('scanStatus').textContent = running ? `${cooldown}${checked}/${planned} checked · ${activeLoads} loading in parallel. ${report}` : (pauseReason ? pauseReason + ' ' : '') + report;
  const items = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  if (items.length) {
    const nodes = items.map(card);
    // Keep existing card nodes to avoid restarting images or losing keyboard focus.
    const keep = new Set(nodes); [...$('grid').children].forEach(el => { if (!keep.has(el)) el.remove(); });
    nodes.forEach((node, i) => { if ($('grid').children[i] !== node) $('grid').insertBefore(node, $('grid').children[i] || null); });
  } else {
    const empty = make('div', 'grid-empty');
    const title = running ? 'Finding your first covers…' : scope.length ? 'No videos in this view yet' : 'Nothing here yet';
    const explanation = running ? 'You can keep browsing. Covers appear as they load.' : $('availabilitySelect').value === 'covers' ? 'Only successfully loaded covers appear here. Load the next batch, retry failed checks, or use Filters to see unchecked videos.' : 'Try another collection, date, or search. Search finds loaded titles, creators, dates, and video IDs.';
    empty.append(make('h2', '', title), make('p', '', explanation)); $('grid').replaceChildren(empty);
  }
}
function stopScan(message = 'Paused. You can continue whenever you like.') {
  epoch++; controller?.abort(); controller = null; running = false; activeLoads = 0; pauseReason = message;
  clearInterval(cooldownTimer); cooldownTimer = null;
  render(); persist();
}
async function scan(retry = false) {
  if (running) return;
  if (!navigator.onLine) { announce('You are offline. Your saved library is still here; reconnect to load covers.'); return; }
  const scope = scopeVideos();
  const pending = scope.filter(v => recordFor(v.id).status === 'pending');
  const recoverable = scope.filter(v => { const r = recordFor(v.id); return r.status === 'retry' && r.errorKind !== 'lookup-miss' && (!r.nextRetryAt || r.nextRetryAt <= Date.now()); });
  // Recover earlier service failures, but keep an ambiguous missing video from
  // repeatedly using every slot in later batches.
  const batch = (retry ? scope.filter(v => ['retry', 'no-cover', 'unavailable'].includes(recordFor(v.id).status)) : [...recoverable.slice(0, 50), ...pending]).slice(0, batchLimit());
  if (!batch.length) return;
  const token = ++epoch, abort = new AbortController(); controller = abort; running = true; checked = 0; planned = batch.length; activeLoads = 0; pauseReason = '';
  let failures = 0;
  clearInterval(cooldownTimer);
  cooldownTimer = setInterval(() => { if (epoch === token && waitUntil > Date.now()) scheduleRender(); }, 1000);
  render();
  scanPromise = (async () => {
    await runQueue(batch, {
      concurrency: parallelLimit(), signal: abort.signal,
      startIntervalMs: serviceIntervalMs, notBefore: waitUntil, maxAttempts: 4,
      work: async (v, signal) => {
        let info = await resolveVideo(v.id, { signal });
        if (info.status === 'resolved') {
          const loaded = await checkImage(info.cover, { signal });
          info = { ...info, status: loaded ? 'ready' : 'no-cover', reason: loaded ? '' : 'The cover image could not load. This does not mean the video was deleted.' };
        }
        return info;
      },
      onResult: (info, v) => {
        if (epoch !== token) return;
        const previous = recordFor(v.id);
        const resolved = { ...previous, ...info, errorKind: null, errorStatus: null, nextRetryAt: 0 };
        records[v.id] = previous.status === 'hidden' ? { ...resolved, status: 'hidden', previousStatus: info.status } : resolved;
        failures = 0; cardCache.delete(v.id); persist();
      },
      onError: (error, v, attempt) => {
        if (epoch !== token) return;
        const previous = recordFor(v.id);
        const canRetry = !error.lookupMiss && attempt.canRetry;
        records[v.id] = { ...previous, status: previous.status === 'hidden' ? 'hidden' : canRetry ? 'pending' : 'retry', checkedAt: Date.now(), nextRetryAt: canRetry ? 0 : Date.now() + (error.lookupMiss ? 86400000 : 900000), errorKind: error.kind || 'network', errorStatus: error.httpStatus || null, reason: String(error.message || 'Cover lookup failed.').slice(0, 200) };
        cardCache.delete(v.id); persist();
        failures = error.lookupMiss ? 0 : failures + 1;
        // Ambiguous per-video lookup misses do not establish a service outage.
        if (error.lookupMiss) return;
        if (failures >= 8) {
          records[v.id].status = previous.status === 'hidden' ? 'hidden' : 'retry';
          records[v.id].nextRetryAt = Date.now() + 900000;
          pauseReason = 'Cover requests are still failing after repeated automatic attempts. Progress saved; try again later.';
          return 'pause';
        }
        const serviceLimit = error.rateLimited || error.kind === 'blocked';
        const exponent = Math.min(3, Math.max(attempt.attempt - 1, Math.floor((failures - 1) / 4)));
        return {
          retry: canRetry,
          cooldownMs: Math.max(Number(error.retryAfterMs) || 0, Math.min(60000, (serviceLimit ? 15000 : 3000) * 2 ** exponent)),
          intervalMs: serviceLimit ? Math.min(6000, Math.max(3000, serviceIntervalMs * 1.5)) : serviceIntervalMs,
          kind: error.kind || (error.rateLimited ? 'rate-limit' : 'network')
        };
      },
      onCooldown: state => {
        if (epoch !== token) return;
        waitUntil = state.until; serviceIntervalMs = state.intervalMs;
        waitReason = state.kind === 'rate-limit' ? 'Cover service asked us to slow down' : state.kind === 'blocked' ? 'Cover service refused a request' : 'Temporary connection problem';
        scheduleRender(); persist();
      },
      onProgress: progress => {
        if (epoch !== token) return;
        checked = progress.completed; activeLoads = progress.active; scheduleRender();
      }
    });
    if (epoch === token) {
      running = false; controller = null; activeLoads = 0;
      clearInterval(cooldownTimer); cooldownTimer = null;
      if (!pauseReason) pauseReason = `Batch finished. Checked ${checked} videos.`;
      render(); persist();
    }
  })();
  await scanPromise;
}
function setCollection(value) {
  collection = ['all', 'likes', 'favorites'].includes(value) ? value : 'all'; page = 1;
  years(); render(); persist();
}
function showDialog(id) { $(id).showModal(); }
function closeVideo() {
  $('videoPlayer').replaceChildren(); $('videoCover').removeAttribute('src');
  if (location.hash.startsWith('#video=')) history.replaceState(null, '', location.pathname + location.search);
  selectedId = '';
}
function openVideo(id) {
  const v = videos.find(v => v.id === id); if (!v) return;
  const r = recordFor(id); selectedId = id;
  $('videoTitle').textContent = r.title || 'Your saved TikTok';
  $('videoAuthor').textContent = r.author ? '@' + r.author.replace(/^@/, '') : statusText(r);
  $('videoDate').textContent = `Saved ${readableDate(dateOf(v))}${r.reason ? ' · ' + r.reason : ''}`;
  $('videoCover').hidden = !r.cover; if (r.cover) { $('videoCover').referrerPolicy = 'no-referrer'; $('videoCover').src = r.cover; $('videoCover').alt = r.title || 'Video cover'; }
  $('videoCover').onerror = () => { $('videoCover').hidden = true; };
  $('videoPlayer').replaceChildren(); $('playBtn').hidden = false;
  document.querySelector('.video-actions').classList.remove('playing');
  $('tiktokLink').href = r.author && /^[\w.]+$/.test(r.author) ? `https://www.tiktok.com/@${r.author}/video/${id}` : videoURL(id);
  $('hideBtn').textContent = r.status === 'hidden' ? 'Restore video' : 'Hide video';
  if (!$('videoDialog').open) $('videoDialog').showModal();
  if (location.hash !== '#video=' + id) history.pushState(null, '', '#video=' + id);
}
function markOpened() {
  if (!selectedId) return;
  records[selectedId] = { ...recordFor(selectedId), openedAt: Date.now() }; cardCache.delete(selectedId); persist(); render();
}
function playVideo() {
  if (!selectedId) return;
  const frame = make('iframe'); frame.src = shareURL(selectedId); frame.title = 'TikTok video player';
  frame.allow = 'fullscreen; encrypted-media; picture-in-picture'; frame.allowFullscreen = true;
  frame.referrerPolicy = 'no-referrer'; $('videoPlayer').replaceChildren(frame); $('playBtn').hidden = true;
  document.querySelector('.video-actions').classList.add('playing'); markOpened();
}
window.addEventListener('message', event => {
  if (event.origin !== 'https://www.tiktok.com' || event.source !== $('videoPlayer').querySelector('iframe')?.contentWindow) return;
  if (selectedId && playerErrorStatus(event.data) === 'unavailable') {
    const id = selectedId; records[id] = { ...recordFor(id), status: 'unavailable', checkedAt: Date.now(), reason: 'The TikTok player reports an invalid or unavailable video.' };
    cardCache.delete(id); $('videoDate').textContent = records[id].reason; announce('TikTok reports this video is unavailable. It is now hidden from the cover view.'); render(); persist();
  }
});

async function importFile(file) {
  if (!file) return;
  if (file.size > 100 * 1024 * 1024) { announce('Choose a TikTok JSON file smaller than 100 MB.'); return; }
  const button = $('importConfirmBtn'); button.disabled = true; button.textContent = 'Reading your export…';
  try {
    const parsed = parseTikTokExport(await file.text());
    stopScan(''); await scanPromise;
    if (demo) records = {};
    demo = false; imported = true; videos = parsed.videos; records = Object.fromEntries(videos.filter(v => records[v.id]).map(v => [v.id, records[v.id]]));
    cardCache.clear(); page = 1; collection = 'all'; $('searchInput').value = ''; $('yearSelect').value = 'all'; $('monthSelect').value = 'all'; $('availabilitySelect').value = 'covers';
    expireRecords(); years(); render(); persist();
    $('importDialog').close();
    announce(`Imported ${parsed.counts.uniqueVideos.toLocaleString()} unique videos. ${parsed.warnings.join(' ')}`);
    void scan();
  } catch (error) {
    const message = error.message || 'Could not read this file.';
    announce(message);
    const inline = $('importError'); if (inline) { inline.textContent = message; inline.hidden = false; }
  } finally { button.disabled = false; button.textContent = 'Choose JSON & load covers'; $('fileInput').value = ''; }
}
function expireRecords() {
  const now = Date.now();
  for (const [id, r] of Object.entries(records)) {
    if (r.status === 'hidden') continue;
    const ttl = r.status === 'unavailable' ? UNAVAILABLE_TTL : COVER_TTL;
    if (!r.checkedAt || now - r.checkedAt > ttl) records[id] = { ...r, status: 'pending', cover: '' };
  }
}
async function exploreDemo() {
  stopScan(''); await scanPromise; clearTimeout(persistTimer); persistTimer = null;
  demo = true; imported = true; records = {}; collection = 'all'; page = 1; cardCache.clear();
  const sampleIds = ['6718335390845095173', '6978560858499427589'];
  videos = sampleIds.map((id, i) => ({ id, url: videoURL(id), sources: i ? ['likes'] : ['likes', 'favorites'], likedAt: `2026-01-0${i + 1}T12:00:00`, favoritedAt: i ? null : '2026-01-01T12:00:00', savedAt: `2026-01-0${i + 1}T12:00:00` }));
  $('availabilitySelect').value = 'covers'; $('searchInput').value = ''; $('monthSelect').value = 'all'; years(); render();
  announce('Demo uses public TikTok examples with sample save dates. Your own library has not been changed.'); await scan();
}
async function clearLocal() {
  if (!$('clearBtn').dataset.confirm) {
    $('clearBtn').dataset.confirm = 'yes'; $('clearBtn').textContent = 'Confirm: clear local library';
    setTimeout(() => { delete $('clearBtn').dataset.confirm; $('clearBtn').textContent = 'Clear local library'; }, 6000); return;
  }
  stopScan(''); await scanPromise; clearTimeout(persistTimer); persistTimer = null;
  try { await clearArchive(); } catch { announce('Could not clear browser storage. Try again before closing this tab.'); return; }
  demo = false; imported = false; videos = []; records = {}; cardCache.clear(); checked = planned = 0; pauseReason = ''; collection = 'all';
  $('clearBtn').textContent = 'Clear local library'; delete $('clearBtn').dataset.confirm; $('settingsDialog').close(); years(); render(); announce('Local library cleared from this browser.');
}

for (const id of ['importBtn', 'importBtnMobile', 'importEmptyBtn']) $(id).onclick = () => { if ($('importError')) $('importError').hidden = true; showDialog('importDialog'); };
$('importConfirmBtn').onclick = () => $('fileInput').click();
$('fileInput').onchange = event => importFile(event.target.files[0]);
for (const [dialog, close] of [['importDialog', 'importCloseBtn'], ['filterDialog', 'filterCloseBtn'], ['settingsDialog', 'settingsCloseBtn'], ['videoDialog', 'videoCloseBtn']]) {
  $(close).onclick = () => $(dialog).close();
  $(dialog).addEventListener('click', event => { if (event.target === $(dialog)) { const rect = $(dialog).getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) $(dialog).close(); } });
}
$('videoDialog').addEventListener('close', closeVideo);
$('filterBtn').onclick = () => showDialog('filterDialog');
$('settingsBtn').onclick = () => showDialog('settingsDialog');
$('settingsBtnMobile').onclick = () => showDialog('settingsDialog');
$('applyFiltersBtn').onclick = () => $('filterDialog').close();
document.querySelectorAll('[data-collection]').forEach(button => button.onclick = () => setCollection(button.dataset.collection));
for (const id of ['sortSelect', 'yearSelect', 'monthSelect', 'availabilitySelect']) $(id).onchange = () => { page = 1; render(); persist(); };
for (const id of ['batchSizeSelect', 'concurrencySelect']) $(id).onchange = () => { render(); persist(); };
let searchTimer; $('searchInput').oninput = () => { clearTimeout(searchTimer); searchTimer = setTimeout(() => { page = 1; render(); }, 130); };
$('pagePrev').onclick = () => { page--; render(); $('libraryTitle').scrollIntoView({ block: 'start' }); };
$('pageNext').onclick = () => { page++; render(); $('libraryTitle').scrollIntoView({ block: 'start' }); };
$('scanBtn').onclick = () => scan(); $('retryBtn').onclick = () => scan(true); $('pauseBtn').onclick = () => stopScan();
$('playBtn').onclick = playVideo; $('tiktokLink').onclick = markOpened;
$('hideBtn').onclick = () => {
  if (!selectedId) return; const r = recordFor(selectedId);
  records[selectedId] = { ...r, status: r.status === 'hidden' ? (r.previousStatus || 'pending') : 'hidden', previousStatus: r.status === 'hidden' ? undefined : r.status };
  cardCache.delete(selectedId); $('videoDialog').close(); render(); persist();
};
$('demoBtn').onclick = exploreDemo; $('clearBtn').onclick = clearLocal;
const exitDemo = make('button', 'button full-width', 'Exit demo');
exitDemo.hidden = true;
$('settingsDialog').append(exitDemo);
exitDemo.onclick = async () => {
  stopScan(''); await scanPromise; clearTimeout(persistTimer); persistTimer = null;
  const saved = await loadArchive().catch(() => null);
  demo = false; videos = saved?.videos || []; records = saved?.records || {}; imported = !!saved?.imported;
  cardCache.clear(); collection = 'all'; page = 1; pauseReason = ''; checked = planned = 0;
  $('searchInput').value = ''; $('availabilitySelect').value = 'covers'; $('monthSelect').value = 'all'; expireRecords(); years(); render(); $('settingsDialog').close();
};
$('settingsDialog').addEventListener('toggle', () => { exitDemo.hidden = !demo; });
window.addEventListener('popstate', () => { if (location.hash.startsWith('#video=')) openVideo(location.hash.slice(7)); else $('videoDialog').close(); });
window.addEventListener('offline', () => { if (running) stopScan('Offline. Reconnect, then retry failed checks.'); announce('You are offline. Saved covers may still be cached by your browser.'); });
document.addEventListener('visibilitychange', () => { if (document.hidden && running) stopScan('Paused while the app is in the background.'); });

try {
  const saved = await loadArchive();
  if (saved?.version === 1 && Array.isArray(saved.videos) && saved.videos.every(v => /^\d{15,25}$/.test(v.id) && Array.isArray(v.sources))) {
    videos = saved.videos; records = saved.records || {}; imported = !!saved.imported; preferences = saved.preferences || {};
    if (saved.backoff?.until > Date.now() && saved.backoff.until < Date.now() + 300000) {
      waitUntil = saved.backoff.until; waitReason = String(saved.backoff.reason || 'Waiting for the cover service');
      serviceIntervalMs = Math.max(1500, Math.min(6000, Number(saved.backoff.intervalMs) || 1500));
    }
    collection = ['all', 'likes', 'favorites'].includes(preferences.collection) ? preferences.collection : 'all';
    expireRecords(); years();
    for (const [id, key] of [['sortSelect', 'sort'], ['yearSelect', 'year'], ['monthSelect', 'month'], ['availabilitySelect', 'availability'], ['batchSizeSelect', 'batchSize'], ['concurrencySelect', 'concurrency']]) if ([...$(id).options].some(option => option.value === preferences[key])) $(id).value = preferences[key];
  }
} catch { localFailure(); }
years(); render();
if (location.hash.startsWith('#video=')) openVideo(location.hash.slice(7));
