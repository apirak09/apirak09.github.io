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
      assert.equal(error.rateLimited,[403,429].includes(status));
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
