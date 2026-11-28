import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTikTokExport, normalizeTikTokUrl, TikTokImportError} from '../parser.mjs';

// Synthetic IDs and dates only. No private export contents belong in tests.
const first = '7000000000000000001', second = '7000000000000000002';
const link = id => `https://www.tiktokv.com/share/video/${id}/`;
const fixture = (favorites = [], likes = []) => ({'Likes and Favorites': {
  'Favorite Videos': {FavoriteVideoList: favorites},
  'Like List': {ItemFavoriteList: likes},
}});

test('normalizes long string IDs, strips trackers and accepts canonical paths', () => {
  assert.equal(normalizeTikTokUrl(`${link(first)}?utm_source=test`).id, first);
  assert.equal(normalizeTikTokUrl(`https://www.tiktok.com/@name/video/${first}`).url, `https://www.tiktok.com/@_/video/${first}`);
  assert.equal(normalizeTikTokUrl(`https://www.tiktok.com/v/${first}.html`).id, first);
});

test('rejects hostile schemes, credentials, arbitrary hosts and non-video links', () => {
  for (const value of ['javascript:alert(1)', `https://tiktok.com.evil.test/@x/video/${first}`, `https://www.tiktok.com@evil.test/@x/video/${first}`, `https://user:secret@www.tiktok.com/@x/video/${first}`, 'https://www.tiktok.com/tag/travel', 'https://vm.tiktok.com/example', `https://www.tiktok.com:444/@x/video/${first}`, null, 42]) {
    assert.equal(normalizeTikTokUrl(value), null, String(value));
  }
});

test('deduplicates video memberships and retains separate liked and favorite dates', () => {
  const result = parseTikTokExport(fixture([
    {Date:'2026-11-20 10:00:00', Link:link(first)},
    {Date:'2026-11-19 10:00:00', Link:link(first)},
  ], [{date:'2026-11-21 11:00:00',link:link(first)}, {date:'2026-11-22 12:00:00',link:link(second)}]));
  assert.equal(result.videos.length, 2);
  assert.equal(result.videos[0].id, second);
  const item = result.videos.find(v=>v.id === first);
  assert.deepEqual(item.sources, ['favorites','likes']);
  assert.equal(item.favoritedAt, '2026-11-20T10:00:00');
  assert.equal(item.likedAt, '2026-11-21T11:00:00');
  assert.equal(item.savedAt, '2026-11-21T11:00:00');
  assert.deepEqual(result.counts, {totalRows:4,uniqueVideos:2,favorites:2,likes:2,duplicateRows:2,invalidRows:0,invalidDates:0});
});

test('does not import hashtags, comments, sounds or arbitrary profile data', () => {
  const data = fixture();
  data['Likes and Favorites']['Favorite Hashtags'] = {FavoriteHashtagList:[{Date:'2026-11-21 00:00:00',Link:link(first)}]};
  data.messages = [{Link:link(second),Date:'2026-11-21 00:00:00'}];
  assert.equal(parseTikTokExport(data).videos.length,0);
});

test('invalid dates keep a usable link without inventing a timezone or date', () => {
  const result = parseTikTokExport(fixture([{Date:'2026-02-30 00:00:00',Link:link(first)}]));
  assert.equal(result.videos[0].savedAt,null);
  assert.equal(result.counts.invalidDates,1);
  assert.equal(result.warnings.length,1);
});

test('handles JSON BOM and missing/invalid export structures with clear errors', () => {
  assert.equal(parseTikTokExport('\uFEFF'+JSON.stringify(fixture())).videos.length,0);
  for (const value of ['{', 'null', '[]', '{}']) assert.throws(()=>parseTikTokExport(value),TikTokImportError);
});

test('keeps valid videos when malformed entries are mixed in', () => {
  const result = parseTikTokExport(fixture([null, {Link:'https://evil.test'}, {Link:link(first),Date:'2026-01-01 00:00:00'}]));
  assert.equal(result.counts.invalidRows,2);
  assert.equal(result.videos.length,1);
});
