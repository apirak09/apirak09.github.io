import test from 'node:test';
import assert from 'node:assert/strict';
import {
  interpretTikwm, resolveVideo, safeImageURL, explicitlyUnavailable,
  playerErrorStatus, checkImage,
} from '../provider.mjs';

// Synthetic fixtures only. The user's export is never sent by these tests.
const ID = '7000000000000000001';
const COVER = 'https://p16-sign-sg.tiktokcdn.com/tos/example.webp?x-expires=123';
const success = (data = {}) => ({code:0,msg:'success',data:{id:ID,cover:COVER,title:'Example video',author:{unique_id:'example'},duration:30,...data}});

test('provider success requires a safe cover and preserves readable metadata', () => {
  const result = interpretTikwm(success(), ID, 12345);
  assert.equal(result.status,'resolved');
  assert.equal(result.cover,COVER);
  assert.equal(result.title,'Example video');
  assert.equal(result.author,'example');
  assert.equal(result.checkedAt,12345);
});

test('a TikWM database ID may differ while a mismatched aweme_id is rejected', () => {
  assert.equal(interpretTikwm(success({id:'provider-row-123'}),ID).status,'resolved');
  assert.equal(interpretTikwm(success({id:'provider-row-123',aweme_id:ID}),ID).status,'resolved');
  assert.throws(()=>interpretTikwm(success({aweme_id:'7000000000000000002'}),ID),/different video/i);
});

test('absence or a hostile URL is no-cover, never confirmed deleted/private', () => {
  assert.equal(interpretTikwm(success({cover:'',origin_cover:''}),ID).status,'no-cover');
  assert.equal(interpretTikwm(success({cover:'https://attacker.example/track.webp'}),ID).status,'no-cover');
  assert.equal(interpretTikwm(success({cover:'',origin_cover:COVER}),ID).status,'resolved');
  assert.equal(interpretTikwm(success({cover:'',images:[COVER]}),ID).status,'resolved');
});

test('image allow-list rejects schemes, credentials and misleading suffixes', () => {
  for (const url of ['http://p16.tiktokcdn.com/a.jpg','javascript:alert(1)','data:image/svg+xml,<svg/>','https://tiktokcdn.com.attacker.example/a.jpg','https://evil-tiktokcdn.com/a.jpg','https://user:secret@p16.tiktokcdn.com/a.jpg','https://www.tikwm.com@attacker.example/a.jpg','//attacker.example/a.jpg',null]) {
    assert.equal(safeImageURL(url),'',String(url));
  }
  for (const url of [COVER,'https://p16-sign.tiktokcdn-us.com/a.jpg','https://p16.tiktokcdn-eu.net/a.jpg','https://v16.tikwm.com/a.jpg','/webp/public-cover.webp']) assert.ok(safeImageURL(url),url);
});

test('generic parsing, blocked, network and rate-limit messages stay retryable', () => {
  for (const message of ['Url parsing is failed! Please check url.','Network timeout','Failed to fetch','Access denied','Server error']) {
    assert.equal(explicitlyUnavailable(message),false,message);
    assert.throws(()=>interpretTikwm({code:-1,msg:message},ID),error => error.message === message && error.rateLimited === false);
  }
  for (const message of ['Too many requests','Rate limit exceeded','Too frequent requests']) {
    assert.throws(()=>interpretTikwm({code:-1,msg:message},ID),error => error.rateLimited === true);
  }
});

test('explicit missing/private/deleted provider evidence confirms unavailable', () => {
  for (const message of ['This video is private.','The video has been deleted.','Video not found','This post does not exist','Deleted video','Couldn\'t find this video']) {
    const result = interpretTikwm({code:-1,msg:message},ID,456);
    assert.equal(result.status,'unavailable',message);
    assert.equal(result.checkedAt,456);
  }
});

test('resolveVideo omits credentials and forwards only the requested video URL', async () => {
  let request;
  const result = await resolveVideo(ID,{fetcher:async (url,options)=>{
    request={url,options}; return {ok:true,json:async()=>success()};
  }});
  assert.equal(result.status,'resolved');
  assert.equal(new URL(request.url).origin,'https://www.tikwm.com');
  assert.equal(new URL(request.url).searchParams.get('url'),`https://www.tiktok.com/@_/video/${ID}`);
  assert.equal(request.options.credentials,'omit');
  assert.equal(request.options.referrerPolicy,'no-referrer');
  assert.equal(request.options.cache,'no-store');
});

test('HTTP and connection failures reject without declaring unavailable', async () => {
  for (const status of [403,429,500,503]) {
    await assert.rejects(resolveVideo(ID,{fetcher:async()=>({ok:false,status})}),error => {
      assert.match(error.message,new RegExp(String(status)));
      assert.equal(error.rateLimited,status === 429);
      assert.equal(error.kind,status === 429 ? 'rate-limit' : status === 403 ? 'blocked' : 'service');
      return true;
    });
  }
  await assert.rejects(resolveVideo(ID,{fetcher:async()=>{throw new TypeError('Failed to fetch');}}),/Failed to fetch/);
  await assert.rejects(resolveVideo(ID,{fetcher:async()=>({ok:true,json:async()=>{throw new SyntaxError('Invalid JSON');}})}),/Invalid JSON/);
});

test('invalid IDs never start a request and caller cancellation is relayed', async () => {
  let requests=0;
  await assert.rejects(resolveVideo('javascript:example',{fetcher:async()=>{requests++;}}),/Invalid TikTok video ID/);
  assert.equal(requests,0);
  const controller = new AbortController(); controller.abort();
  await assert.rejects(resolveVideo(ID,{signal:controller.signal,fetcher:async(_url,options)=>{
    assert.equal(options.signal.aborted,true);
    throw new DOMException('Aborted','AbortError');
  }}),{name:'AbortError'});
});

test('official player INVALID_VIDEO differs from infrastructure/playback errors', () => {
  const message = code => ({'x-tiktok-player':true,type:'onPlayerError',value:{errorCode:code}});
  assert.equal(playerErrorStatus(message(1001)),'unavailable');
  for (const code of [2001,3001,3002]) assert.equal(playerErrorStatus(message(code)),null);
  assert.equal(playerErrorStatus({type:'onPlayerError',value:{errorCode:1001}}),null);
  assert.equal(playerErrorStatus({'x-tiktok-player':true,type:'onStateChange',value:{errorCode:1001}}),null);
});

test('cover validation requires a real-sized loaded image and handles failure/cancel', async () => {
  const previousImage = globalThis.Image;
  let mode='success';
  globalThis.Image=class {
    naturalWidth=300; naturalHeight=500;
    set src(value) {
      if (!value) return;
      if (mode==='tiny') this.naturalWidth=this.naturalHeight=1;
      queueMicrotask(()=>mode==='error'?this.onerror?.():this.onload?.());
    }
  };
  try {
    assert.equal(await checkImage(COVER),true);
    mode='tiny'; assert.equal(await checkImage(COVER),false);
    mode='error'; assert.equal(await checkImage(COVER),false);
    const controller=new AbortController(); controller.abort();
    await assert.rejects(checkImage(COVER,{signal:controller.signal}),{name:'AbortError'});
  } finally { globalThis.Image=previousImage; }
});

// Retry scheduling and cancellation classification use synthetic responses.
const response = (status, json = {}, retryAfter) => ({
  status, ok: status >= 200 && status < 300,
  headers: new Headers(retryAfter === undefined ? {} : { 'Retry-After': retryAfter }),
  async json() { return json; }
});
const rejection = async promise => {
  try { await promise; assert.fail('Expected rejection'); }
  catch (error) { if (error.code === 'ERR_ASSERTION') throw error; return error; }
};

test('clear rate-limit messages classify without matching unrelated words', () => {
  for (const message of ['Rate limit exceeded', 'Rate-limited', 'Too many requests', 'Requests are too frequent', 'Request frequency is too high', 'Free API limit reached']) {
    assert.throws(() => interpretTikwm({ code: -1, msg: message }, ID), error => error.kind === 'rate-limit' && error.rateLimited === true && error.lookupMiss === false, message);
  }
  for (const message of ['Could not generate a cover', 'Video duration limit exceeded', 'An unrelated error occurred', 'A frequently asked question', 'Please calibrate the service']) {
    assert.throws(() => interpretTikwm({ code: -1, msg: message }, ID), error => error.kind === 'service' && error.rateLimited === false, message);
  }
});

test('generic URL parsing failures are retryable per-video misses', () => {
  for (const message of ['Url parsing is failed! Please check url.', 'Could not parse this video URL', 'Unable to resolve this link', 'No video data found']) {
    assert.throws(() => interpretTikwm({ code: -1, msg: message }, ID), error => error.kind === 'lookup-miss' && error.lookupMiss === true && error.retryable === true && error.rateLimited === false);
  }
});

test('confirmed unavailable and successful metadata retain their behavior', () => {
  assert.equal(interpretTikwm({ code: -1, msg: 'This video is private' }, ID, 123).status, 'unavailable');
  assert.equal(interpretTikwm({ code: 0, data: { aweme_id: ID, cover: 'https://p16.tiktokcdn.com/cover.jpg', title: 'A video' } }, ID, 123).status, 'resolved');
  assert.equal(interpretTikwm({ code: 0, data: { aweme_id: ID } }, ID).status, 'no-cover');
  assert.equal(safeImageURL('https://attacker.example/image.jpg'), '');
  assert.equal(safeImageURL('javascript:alert(1)'), '');
});

test('HTTP 429 is rate-limited and retains Retry-After seconds', async () => {
  const error = await rejection(resolveVideo(ID, { fetcher: async () => response(429, {}, '45') }));
  assert.equal(error.httpStatus, 429);
  assert.equal(error.kind, 'rate-limit');
  assert.equal(error.rateLimited, true);
  assert.equal(error.retryAfterMs, 45000);
});

test('HTTP 403 is blocked without asserting a proven rate limit', async () => {
  const error = await rejection(resolveVideo(ID, { fetcher: async () => response(403, {}, '12') }));
  assert.equal(error.httpStatus, 403);
  assert.equal(error.kind, 'blocked');
  assert.equal(error.rateLimited, false);
  assert.equal(error.retryAfterMs, 12000);
});

test('HTTP 5xx remains retryable service failure', async () => {
  const error = await rejection(resolveVideo(ID, { fetcher: async () => response(503, {}, '9999') }));
  assert.equal(error.kind, 'service');
  assert.equal(error.httpStatus, 503);
  assert.equal(error.retryable, true);
  assert.equal(error.rateLimited, false);
  assert.equal(error.retryAfterMs, 300000);
});

test('Retry-After HTTP dates retain a bounded future delay', async () => {
  const header = new Date(Date.now() + 65000).toUTCString();
  const before = Date.now();
  const error = await rejection(resolveVideo(ID, { fetcher: async () => response(429, {}, header) }));
  assert.ok(error.retryAfterMs <= Date.parse(header) - before);
  assert.ok(error.retryAfterMs >= 63000);
});

test('invalid, expired, missing and excessive Retry-After values are safe', async () => {
  for (const [header, expected] of [['nonsense', 0], ['-2', 0], ['Wed, 01 Jan 2020 00:00:00 GMT', 0], [undefined, 0], ['1.5', 1500], ['999999', 300000]]) {
    const error = await rejection(resolveVideo(ID, { fetcher: async () => response(429, {}, header) }));
    assert.equal(error.retryAfterMs, expected, String(header));
  }
});

test('provider JSON errors retain response status, Retry-After and safe messages', async () => {
  const message = `URL parsing failed for https://www.tiktok.com/@_/video/${ID}\n${ID} ${'x'.repeat(300)}`;
  const error = await rejection(resolveVideo(ID, { fetcher: async () => response(200, { code: -1, msg: message }, '9') }));
  assert.equal(error.httpStatus, 200);
  assert.equal(error.kind, 'lookup-miss');
  assert.equal(error.retryAfterMs, 9000);
  assert.ok(error.message.length <= 200);
  assert.equal(error.message.includes(ID), false);
  assert.equal(error.message.includes('https://'), false);
  assert.equal(/[\r\n]/.test(error.message), false);
});

test('fetch failures are network failures and unreadable JSON is a service failure', async () => {
  const network = await rejection(resolveVideo(ID, { fetcher: async () => { throw new TypeError(`Failed to fetch ${ID}`); } }));
  assert.equal(network.kind, 'network');
  assert.equal(network.rateLimited, false);
  assert.equal(network.message.includes(ID), false);
  assert.equal(network.httpStatus, undefined);
  const unreadable = await rejection(resolveVideo(ID, { fetcher: async () => ({ ...response(200), async json() { throw new SyntaxError('bad JSON'); } }) }));
  assert.equal(unreadable.kind, 'service');
  assert.equal(unreadable.httpStatus, 200);
});

test('already cancelled caller does not issue a request', async () => {
  const controller = new AbortController();
  controller.abort();
  let calls = 0;
  const error = await rejection(resolveVideo(ID, { signal: controller.signal, fetcher: async () => { calls++; return response(200); } }));
  assert.equal(calls, 0);
  assert.equal(error.kind, 'cancelled');
  assert.equal(error.cancelled, true);
  assert.equal(error.timeout, false);
  assert.equal(error.retryable, false);
});

const abortingFetcher = async (_url, { signal }) => new Promise((_resolve, reject) => {
  signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true });
});

test('owned 12-second deadline is a timeout rather than a user cancellation', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = rejection(resolveVideo(ID, { fetcher: abortingFetcher }));
  t.mock.timers.tick(12000);
  const error = await pending;
  assert.equal(error.kind, 'timeout');
  assert.equal(error.timeout, true);
  assert.equal(error.cancelled, false);
  assert.equal(error.rateLimited, false);
});

test('caller abort remains cancellation even when deadline also expires', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const controller = new AbortController();
  const pending = rejection(resolveVideo(ID, { signal: controller.signal, fetcher: abortingFetcher }));
  t.mock.timers.tick(12000);
  controller.abort();
  const error = await pending;
  assert.equal(error.kind, 'cancelled');
  assert.equal(error.timeout, false);
});

test('late success after an ignored caller abort is still cancelled', async () => {
  const controller = new AbortController();
  const error = await rejection(resolveVideo(ID, { signal: controller.signal, fetcher: async () => {
    controller.abort();
    return response(200, { code: 0, data: { cover: 'https://www.tikwm.com/cover.jpg' } });
  } }));
  assert.equal(error.kind, 'cancelled');
});
