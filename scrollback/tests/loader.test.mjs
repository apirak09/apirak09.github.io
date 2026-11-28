import test from 'node:test';
import assert from 'node:assert/strict';
import {runQueue} from '../queue.mjs';
import {createScanHarness,flush as flushApp} from './helpers/actual-scan.mjs';

// Deterministic synthetic work: requests stay pending until the test settles
// them. No timers, real fetches, account state, or private export are involved.
const fixtures = count => Array.from({length:count},(_,index)=>({id:String(7000000000000000000n+BigInt(index))}));
const flush = async () => {for(let step=0;step<30;step++) await Promise.resolve();};
const value = (item,extra={})=>({id:item.id,status:'ready',...extra});

function startQueue(items,{concurrency=4,controller=new AbortController(),onError}={}) {
  const harness={calls:[],results:[],errors:[],progress:[],active:0,maxActive:0,done:false,controller};
  harness.promise=runQueue(items,{
    concurrency,signal:controller.signal,
    work:(item,signal)=>{
      harness.active++; harness.maxActive=Math.max(harness.maxActive,harness.active);
      const call={item,signal,settled:false}; harness.calls.push(call);
      return new Promise((resolve,reject)=>{call.resolve=resolve;call.reject=reject;}).finally(()=>harness.active--);
    },
    onResult:(result,item)=>harness.results.push({result,item}),
    onError:(error,item)=>{
      harness.errors.push({error,item}); return onError?.(error,item);
    },
    onProgress:progress=>harness.progress.push({...progress}),
  }).then(summary=>{harness.done=true;harness.summary=summary;return summary;});
  harness.resolve=async(call,extra={})=>{
    assert.equal(call.settled,false,'Each synthetic operation settles once');call.settled=true;
    call.resolve(value(call.item,extra));await flush();
  };
  harness.reject=async(call,error)=>{assert.equal(call.settled,false);call.settled=true;call.reject(error);await flush();};
  return harness;
}

async function finishAll(harness) {
  for(let turn=0;!harness.done && turn<10000;turn++) {
    const call=harness.calls.find(call=>!call.settled);
    if(call) await harness.resolve(call); else await flush();
  }
  assert.equal(harness.done,true,'Queue must settle within bounded microtasks');
  return harness.promise;
}

test('120 tasks overlap in four workers, exceed 48, and claim each ID once', async()=>{
  const items=fixtures(120), harness=startQueue(items);
  await flush();
  assert.equal(harness.calls.length,4,'Initial requests must overlap before any response');
  assert.equal(harness.maxActive,4);
  const summary=await finishAll(harness);
  assert.equal(summary.total,120);assert.equal(summary.started,120);assert.equal(summary.completed,120);
  assert.equal(summary.paused,false);
  assert.equal(harness.maxActive,4,'The configured whole-operation limit is respected');
  assert.equal(new Set(harness.calls.map(call=>call.item.id)).size,120,'No request IDs are duplicated');
  assert.equal(new Set(harness.results.map(({item})=>item.id)).size,120);
  assert.equal(harness.results.length,120);
  assert.ok(harness.progress.every(entry=>entry.active<=4));
});

test('out-of-order completion appears immediately and frees the next worker slot', async()=>{
  const harness=startQueue(fixtures(8));await flush();
  const third=harness.calls[2];
  await harness.resolve(third,{title:'Fast third item'});
  assert.equal(harness.results.length,1,'A slow first request must not delay later covers');
  assert.equal(harness.results[0].item.id,third.item.id);
  assert.equal(harness.calls.length,5,'The next item starts without waiting for the oldest request');
  await harness.resolve(harness.calls[4]);
  assert.equal(harness.results[1].item.id,harness.calls[4].item.id);
  await finishAll(harness);
});

test('rate-limit pause stops claims while preserving active successful covers', async()=>{
  const harness=startQueue(fixtures(20),{onError:error=>error.rateLimited?'pause':undefined});
  await flush();assert.equal(harness.calls.length,4);
  await harness.reject(harness.calls[1],Object.assign(new Error('Rate limit'),{rateLimited:true}));
  assert.equal(harness.calls.length,4,'No fifth request starts after the pause decision');
  await finishAll(harness);
  assert.equal(harness.summary.paused,true);
  assert.equal(harness.summary.started,4);
  assert.equal(harness.calls.length,4);
  assert.equal(harness.results.length,3,'Already active successes must remain available');
  assert.equal(harness.errors.length,1);
  assert.equal(harness.summary.completed,4);
});

test('transient failures do not halt other tasks; no-cover values remain retryable data', async()=>{
  const harness=startQueue(fixtures(7));await flush();
  await harness.reject(harness.calls[0],new TypeError('Failed to fetch'));
  await harness.resolve(harness.calls[1],{status:'no-cover'});
  await finishAll(harness);
  assert.equal(harness.calls.length,7);
  assert.equal(harness.errors.length,1);
  assert.equal(harness.results.length,6);
  assert.equal(harness.results.find(({item})=>item.id===harness.calls[1].item.id).result.status,'no-cover');
  assert.equal(harness.summary.paused,false);
});

test('abort and immediate resume isolate old results, errors, progress, and claims', async()=>{
  const items=fixtures(12),old=startQueue(items);await flush();
  const before={results:old.results.length,errors:old.errors.length,progress:old.progress.length,calls:old.calls.length};
  old.controller.abort();
  // Immediate resume starts a separate invocation while the old work is still
  // pending. The synthetic old provider deliberately ignores cancellation.
  const resumed=startQueue(items);await flush();
  assert.equal(resumed.calls.length,4);
  await old.resolve(old.calls[0],{title:'STALE'});
  await old.reject(old.calls[1],new Error('STALE failure'));
  await finishAll(old);
  assert.equal(old.calls.length,before.calls,'Aborted work cannot claim more IDs');
  assert.equal(old.results.length,before.results,'Late old successes cannot commit');
  assert.equal(old.errors.length,before.errors,'Late old failures cannot commit');
  assert.equal(old.progress.length,before.progress,'Late old work cannot update progress');
  await finishAll(resumed);
  assert.equal(resumed.results.length,items.length);
  assert.ok(resumed.results.every(({result})=>result.title!=='STALE'));
});

test('a signal aborted before starting makes no requests or callbacks', async()=>{
  const controller=new AbortController();controller.abort();
  const harness=startQueue(fixtures(10),{controller});await harness.promise;
  assert.equal(harness.calls.length,0);
  assert.equal(harness.results.length,0);assert.equal(harness.errors.length,0);assert.equal(harness.progress.length,0);
});

test('actual app scan defaults to 300 tasks and four overlapping cover lookups', async()=>{
  const h=await createScanHarness({count:420}),run=h.start();await flushApp();
  assert.equal(h.state().planned,300);
  await h.prime(run);
  assert.equal(h.calls.length,4);
  await h.finish(run);
  const state=h.state();
  assert.equal(h.maxInFlight,4);
  assert.equal(h.calls.length,300);assert.equal(state.checked,300);
  assert.equal(new Set(h.calls.map(call=>call.id)).size,300);
  assert.equal(Object.values(state.records).filter(record=>record.status==='ready').length,300);
  assert.equal(state.running,false);assert.equal(state.activeLoads,0);
});

test('actual app batch all and concurrency six controls reach every requested entry', async()=>{
  const h=await createScanHarness({count:123,batch:'all',concurrency:'6'}),run=h.start();await flushApp();
  await h.prime(run);
  assert.equal(h.state().planned,123);assert.equal(h.calls.length,6);
  await h.finish(run);assert.equal(h.state().checked,123);assert.equal(h.maxInFlight,6);
});

test('actual app keeps metadata+image validation in the same worker slot', async()=>{
  const h=await createScanHarness({count:8,deferImages:true}),run=h.start();await flushApp();
  await h.prime(run);
  await h.resolve(h.calls[2]);
  assert.equal(h.images.length,1);assert.equal(h.calls.length,4,'Image validation must keep the worker occupied');
  await h.resolveImage(h.images[0]);
  await h.advance(1500);
  assert.equal(h.calls.length,5,'Next task starts after a cover is validated');
  assert.equal(h.state().records[h.calls[2].id].status,'ready');
  await h.finish(run);
});

test('actual app pause and immediate resume cannot accept stale records or progress', async()=>{
  const h=await createScanHarness({count:8}),old=h.start();await flushApp();
  await h.prime(old);
  const oldCalls=[...h.calls];h.stop('Paused for test');
  const resumed=h.start();await flushApp();
  await h.prime(resumed);
  const before=h.state();
  assert.equal(h.calls.filter(call=>call.epoch===resumed.epoch).length,4);
  for(const call of oldCalls) await h.resolve(call,{title:'STALE result'});
  await h.finish(old);
  assert.deepEqual(h.state(),before,'Old run must not change the new run state');
  await h.finish(resumed);
  const after=h.state();assert.equal(after.checked,8);
  assert.equal(Object.keys(after.records).length,8);
  assert.ok(Object.values(after.records).every(record=>record.title!=='STALE result'));
});

test('actual app automatically recovers from one rate limit and retains active successes', async()=>{
  const h=await createScanHarness({count:30}),run=h.start();await flushApp();
  await h.prime(run);
  await h.reject(h.calls[0],Object.assign(new Error('Too many requests'),{rateLimited:true}));
  assert.equal(h.calls.length,4);await h.finish(run);
  const state=h.state();
  assert.equal(h.calls.length,31);assert.equal(state.checked,30);
  assert.equal(Object.values(state.records).filter(record=>record.status==='ready').length,30);
  assert.equal(state.records[h.calls[0].id].status,'ready');
  assert.doesNotMatch(state.pauseReason,/busy|blocked/i);assert.equal(state.running,false);
});

test('actual app distinguishes transient lookup failures, failed images, and loaded covers', async()=>{
  const h=await createScanHarness({count:9,imageResult:cover=>!cover.includes('7000000000000000001')}),run=h.start();await flushApp();
  await h.prime(run);
  await h.reject(h.calls[0],new TypeError('Failed to fetch'));
  await h.finish(run);
  const state=h.state();
  assert.equal(state.checked,9);assert.equal(h.calls.length,10);
  assert.equal(state.records[h.calls[0].id].status,'ready');
  assert.equal(state.records['7000000000000000001'].status,'no-cover');
  assert.match(state.records['7000000000000000001'].reason,/does not mean.*deleted/i);
  assert.equal(Object.values(state.records).filter(record=>record.status==='ready').length,8);
});
