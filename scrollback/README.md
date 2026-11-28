# Scrollback

A phone-friendly, cover-first viewer for TikTok JSON data exports. Open
https://apirak09.github.io/scrollback/ and choose **Import TikTok data**.

The original JSON is read locally. Only normalized video records are saved in
IndexedDB on that browser. No export or personal history is bundled in this
repository. Importing starts a batch of up to 300 cover lookups by default; the import dialog
explains that individual video links go to the third-party TikWM service. There
is no account, paid tier, analytics, or server to configure.

## Behavior

- All videos, likes, and favorites; duplicate video IDs are merged while keeping
  each collection's own save date. Filter by year/month and sort oldest/newest.
- Search loaded titles and creators, video IDs, and saved dates. Metadata for
  unchecked videos is not yet searchable by title.
- The default view contains only covers that actually loaded. Private/deleted
  responses, missing covers, expired images, and unresolved videos stay out.
  Filters expose pending/retry and unavailable/manually hidden records.
- Temporary network/CORS/rate-limit failures are retryable, never proof of
  deletion. Generic provider parsing errors are also retryable. Only explicit
  unavailable messages or TikTok player's INVALID_VIDEO error mark unavailable.
- Four cover loads can remain in flight by default, including metadata and image
  validation. Request starts share a 1.5-second minimum interval, including retries,
  to avoid simultaneous bursts. Settings offers 2, 4, or 6 loads. This interval is
  conservative client pacing, not a verified allowance from the free provider.
  The batch selector offers 100, 300 (default), 500, or all remaining videos.
- Temporary failures retry automatically, with up to four total attempts per video.
  All workers share a cooldown: rate-limit or blocked responses initially wait at
  least 15 seconds, while connection failures initially wait three seconds. Delays
  grow on repeated failures; readable Retry-After headers are honored up to five
  minutes. Rate/blocked responses also slow later request starts. The status shows
  an automatic retry countdown, while successful in-flight covers are kept.
- URL parsing failures concern individual videos, stay retryable, and never prove
  deletion or an outage. Existing service-failure records can recover in a later
  batch. Exhausted transient failures wait 15 minutes before automatic requeue;
  the explicit Retry button can request them sooner while respecting service cooldown.
- Eight consecutive infrastructure failures stop an extended outage with an honest
  message and saved progress. Manual pause immediately cancels work and countdown
  waits; scan also pauses in the background. Resuming respects an existing provider
  cooldown. Active cooldowns survive page refreshes. No endless background retries.
- Results appear as each cover finishes. UI updates are grouped and local progress
  is saved periodically during a continuous batch, rather than only at its end.
- Covers are checked before entering the gallery, cached for six hours, and
  rechecked after expiry. A cached cover that fails is removed and can be retried.
  Unavailable results expire after a day; manual hiding lasts until restored.
- 24 cards per page keep large exports usable. The next cover batch is explicit.
- Cover taps open a detail sheet. **Play here** loads TikTok's official player
  only on request. **Open in TikTok** uses a normal HTTPS app/universal link;
  Android decides whether to open the installed app or the TikTok website.
  Playback, app opening, and video availability depend on TikTok and the device.
- Settings can clear the local archive. Import again on another browser/device;
  this is intentionally not a cloud-synced library.

## Hosting and checks

Buildless HTML, CSS, and ES modules; suitable for GitHub Pages at `/scrollback/`.
Serve the repository root using `python -m http.server 4174`, then open
http://localhost:4174/scrollback/. ES modules require HTTP rather than file://.

Run tests from this directory with:

```sh
node --test tests/parser.test.mjs tests/provider.test.mjs tests/loader.test.mjs tests/backoff.test.mjs
```

Tests contain synthetic fixtures only. The public demo uses official TikTok
example videos and clearly labeled sample save dates; it does not overwrite an
imported library. Exit it through Settings or reload the page.

## Reference and service limits

Inspired by the public interaction model at https://scroll-back.com/app.
Implementation and interface assets are original. Scroll Back's proprietary
backend, account system, and paid tiers are not dependencies.

GitHub Pages cannot execute a metadata proxy. Covers therefore depend on TikWM's
browser-accessible API and TikTok's image CDNs. A public example was verified to
return a real cover with `Access-Control-Allow-Origin: *`; this is an observed
behavior, not a service guarantee. Provider policy or browser changes can require
an update to `provider.mjs`. Cover success does not guarantee playback permission.

Official references:
- https://developers.tiktok.com/docs/en/embed-player
- https://developers.tiktok.com/docs/en/embed-videos

Independent project, not affiliated with TikTok, TikWM, or Scroll Back.
